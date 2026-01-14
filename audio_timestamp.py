import librosa
import numpy as np
import soundfile as sf
import re


TARGET_SR = 16000
SILENCE_THRESHOLD_DB = -40  # More sensitive to quiet speech
MIN_PAUSE_DURATION = 0.25  # seconds - refined for better pause detection
MIN_SPEECH_DURATION = 0.15  # Minimum speech segment length to reduce noise detection


def load_audio(path):
    y, sr = librosa.load(path, sr=TARGET_SR, mono=True)
    return y, sr


def compute_pauses(y, sr):
    intervals = librosa.effects.split(
        y,
        top_db=abs(SILENCE_THRESHOLD_DB)
    )

    total_duration = len(y) / sr
    
    # Filter out very short speech segments (likely noise)
    filtered_intervals = [
        (start, end) for start, end in intervals 
        if (end - start) / sr >= MIN_SPEECH_DURATION
    ]
    
    speech_duration = sum((end - start) / sr for start, end in filtered_intervals)
    silence_duration = total_duration - speech_duration

    pause_count = 0
    pause_durations = []
    for i in range(len(filtered_intervals) - 1):
        gap = (filtered_intervals[i+1][0] - filtered_intervals[i][1]) / sr
        if gap >= MIN_PAUSE_DURATION:
            pause_count += 1
            pause_durations.append(gap)

    avg_pause_duration = np.mean(pause_durations) if pause_durations else 0

    return {
        "total_duration": total_duration,
        "speech_duration": speech_duration,
        "silence_duration": silence_duration,
        "pause_count": pause_count,
        "avg_pause_duration": avg_pause_duration
    }


def parse_timestamped_transcript(transcript):
    """
    Parse timestamped transcript from list of dictionaries.
    Expected format:
    [
        {'start': 0.96, 'end': 7.36, 'segment': 'text...', 'start_offset': 12, 'end_offset': 92},
        ...
    ]
    """
    segments = []
    
    # Handle list of dictionaries format
    if isinstance(transcript, list):
        for item in transcript:
            if isinstance(item, dict) and 'start' in item and 'end' in item and 'segment' in item:
                start_time = float(item['start'])
                end_time = float(item['end'])
                text = item['segment']
                segments.append((start_time, end_time, text.strip()))
    # Handle legacy string format (regex pattern)
    elif isinstance(transcript, str):
        pattern = r"(\d+\.\d+)s - (\d+\.\d+)s : (.*)"
        for match in re.finditer(pattern, transcript):
            start_time = float(match.group(1))
            end_time = float(match.group(2))
            text = match.group(3)
            segments.append((start_time, end_time, text.strip()))

    return segments


# -------------------------------
# SPEECH RATE (WORDS PER MINUTE)
# -------------------------------
def compute_speech_rate(transcript_segments, speech_duration_sec):
    if speech_duration_sec <= 0:
        return 0

    words = sum(len(segment[2].split()) for segment in transcript_segments)
    wpm = (words / speech_duration_sec) * 60
    return wpm

# -------------------------------
# ENERGY / CONFIDENCE SCORE
# -------------------------------
def compute_energy_score(y, sr):
    """
    Enhanced energy/confidence score combining:
    - RMS (loudness baseline)
    - Spectral Rolloff (energy concentration in speech frequencies)
    - MFCC variance (voice consistency & clarity)
    """
    # 1. RMS-based loudness score
    rms = librosa.feature.rms(y=y)[0]
    mean_energy = np.mean(rms)
    
    loudness_score = np.interp(
        mean_energy,
        [0.005, 0.15],
        [20, 95]
    )
    
    # 2. Spectral Rolloff (% of energy below a frequency)
    # For speech, most energy should be in lower frequencies (< 8000 Hz)
    spectral_rolloff = librosa.feature.spectral_rolloff(y=y, sr=sr)[0]
    mean_rolloff = np.mean(spectral_rolloff)
    
    # Ideal rolloff for clear speech: 3000-6000 Hz
    rolloff_score = np.interp(
        mean_rolloff,
        [1000, 8000],
        [40, 100]
    )
    
    # 3. MFCC-based voice consistency
    # MFCCs capture the way humans perceive sound frequencies
    mfccs = librosa.feature.mfcc(y=y, sr=sr, n_mfcc=13)
    # Lower variance = more consistent/stable voice
    mfcc_variance = np.mean(np.var(mfccs, axis=1))
    
    # Ideal MFCC variance for clear speech: 20-60
    consistency_score = np.interp(
        mfcc_variance,
        [10, 100],
        [70, 40]
    )
    
    # 4. Spectral Centroid score (for spectral quality)
    spectral_centroids = librosa.feature.spectral_centroid(y=y, sr=sr)[0]
    mean_spectral_centroid = np.mean(spectral_centroids)
    
    spectral_score = np.interp(
        mean_spectral_centroid,
        [1500, 4000],
        [50, 100]
    )
    
    # Combined energy/confidence score
    # Weighted average: emphasis on loudness and spectral quality
    combined_score = (
        loudness_score * 0.3 +      # Amplitude matters
        rolloff_score * 0.25 +      # Frequency distribution
        spectral_score * 0.25 +     # Spectral quality
        consistency_score * 0.2     # Voice stability
    )
    
    return int(np.clip(combined_score, 0, 100))

# -------------------------------
# FLUENCY SCORE
# -------------------------------
def compute_fluency_score(pause_count, silence_ratio, avg_pause_duration):
    score = 100

    # More nuanced pause penalization
    if pause_count <= 3:
        pause_penalty = pause_count * 3
    elif pause_count <= 8:
        pause_penalty = 9 + (pause_count - 3) * 4
    else:
        pause_penalty = 29 + (pause_count - 8) * 5

    # Penalize excessive silence
    silence_penalty = silence_ratio * 40

    # Penalize very long average pauses (hesitation indicator)
    if avg_pause_duration > 1.5:
        pause_penalty += 10

    score -= pause_penalty + silence_penalty

    return int(np.clip(score, 0, 100))

# -------------------------------
# SPEECH RATE SCORE
# -------------------------------
def compute_speech_rate_score(wpm):
    # Ideal spoken English: 110–160 WPM
    if 110 <= wpm <= 160:
        return 90 + min((wpm - 110) / 50 * 10, 10)

    if wpm < 110:
        # Too slow: gradual penalty
        return max(40, (wpm / 110) * 90)

    if wpm > 160:
        # Too fast: gradual penalty
        return max(40, (160 / wpm) * 90)

    return 50


# -------------------------------
# CLARITY & ARTICULATION SCORE
# -------------------------------
def compute_clarity_score(y, sr):
    """
    Analyze clarity based on spectral characteristics.
    Uses spectral centroid and zero crossing rate.
    """
    # Spectral centroid: brightness of speech
    spectral_centroids = librosa.feature.spectral_centroid(y=y, sr=sr)[0]
    mean_spectral_centroid = np.mean(spectral_centroids)
    
    # Ideal spectral centroid for clear speech: 2000-4000 Hz
    centroid_score = np.interp(
        mean_spectral_centroid,
        [1500, 4000],
        [50, 100]
    )
    
    # Zero crossing rate: indicates fricatives and voice activity
    zcr = librosa.feature.zero_crossing_rate(y)[0]
    mean_zcr = np.mean(zcr)
    
    # Expected ZCR for clear speech
    zcr_score = np.interp(
        mean_zcr,
        [0.01, 0.15],
        [40, 95]
    )
    
    # Combined clarity score
    clarity = int(np.clip((centroid_score + zcr_score) / 2, 0, 100))
    
    return clarity

# -------------------------------
# MAIN SCORING FUNCTION
# -------------------------------
def score_audio(audio_path, timestamped_transcript):
    audio, sr_original = librosa.load(audio_path, sr=None, mono=True)
    y = librosa.resample(audio, orig_sr=sr_original, target_sr=TARGET_SR)
    sr = TARGET_SR
    
    # Normalize audio to prevent clipping
    if np.max(np.abs(y)) > 0:
        y = y / np.max(np.abs(y))

    # Process the timestamped transcript
    transcript_segments = parse_timestamped_transcript(timestamped_transcript)

    pause_data = compute_pauses(y, sr)
    silence_ratio = pause_data["silence_duration"] / pause_data["total_duration"]

    speech_duration_sec = pause_data["speech_duration"]
    wpm = compute_speech_rate(transcript_segments, speech_duration_sec)

    scores = {
        "Fluency": compute_fluency_score(
            pause_data["pause_count"], 
            silence_ratio,
            pause_data["avg_pause_duration"]
        ),
        "Speech Rate": int(compute_speech_rate_score(wpm)),
        "Energy": compute_energy_score(y, sr),
        "Clarity": compute_clarity_score(y, sr),
    }

    return {
        "Audio Metrics": scores,
        "Raw Stats": {
            "Words Per Minute": float(round(wpm, 2)),
            "Pause Count": pause_data["pause_count"],
            "Average Pause Duration (s)": float(round(pause_data["avg_pause_duration"], 2)),
            "Silence Ratio": float(round(silence_ratio, 2)),
            "Total Duration (s)": float(round(pause_data["total_duration"], 2))
        }
    }

# -------------------------------
# CLI USAGE
# -------------------------------
if __name__ == "__main__":
    AUDIO_FILE = "record.mp3"
    TIMESTAMPED_TRANSCRIPT = """
    0.96s - 3.04s : Hello, hello, hello.
    4.64s - 8.56s : Uh, we are going to test the microphone here.
    9.44s - 19.12s : Like, I would like to speak on a topic which is, I guess, oh, okay, okay, okay.
    25.2s - 31.6s : Uh, we can yes, yes.
    """

    result = score_audio(AUDIO_FILE, TIMESTAMPED_TRANSCRIPT)
    print(result)
