from flask import Flask, request, jsonify
import os
import tempfile
from flask_cors import CORS
from client import transcribe_audio
from audio_timestamp import score_audio as score_audio_timestamp
from llm import analyze_with_ollama
from auth import auth_bp
from assessment import assessment_bp
from db import create_indexes
import librosa
import soundfile as sf

app = Flask(__name__)
CORS(app)

# Register blueprints
app.register_blueprint(auth_bp)
app.register_blueprint(assessment_bp)

# Initialize database indexes
create_indexes()
@app.route('/evaluate', methods=['POST'])
def evaluate():
    if 'topic' not in request.form:
        return jsonify({'error': 'topic is required'}), 400
    if 'audio' not in request.files:
        return jsonify({'error': 'audio file is required'}), 400

    topic = request.form['topic']
    audio_file = request.files['audio']

    # Save the uploaded file temporarily
    with tempfile.NamedTemporaryFile(delete=False, suffix='.wav') as temp_file:
        # Convert the uploaded audio file to mono
        with tempfile.NamedTemporaryFile(delete=False, suffix='.wav') as temp_audio:
            audio_file.save(temp_audio.name)
            audio, sr = librosa.load(temp_audio.name, sr=None, mono=True)
            sf.write(temp_file.name, audio, sr)
        temp_path = temp_file.name

    try:
        # Transcribe audio
        output = transcribe_audio(temp_path)
        if output is None or 'transcription' not in output:
            return jsonify({'error': 'Failed to transcribe audio'}), 500
        transcript = output['transcription']
        segment = output['segment']
        audio_metrics = score_audio_timestamp(temp_path, segment)

        # Read system prompt
        with open('system_prompt.txt', 'r') as f:
            sys_prompt = f.read()

        # Analyze with LLM
        result = analyze_with_ollama(transcript, sys_prompt, topic,audio_metrics)

        # Return result as JSON
        return jsonify(result.model_dump())

    except Exception as e:
        return jsonify({'error': str(e)}), 500
    finally:
        # Clean up temp file
        if os.path.exists(temp_path):
            os.remove(temp_path)
        if os.path.exists(temp_audio.name):
            os.remove(temp_audio.name)

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=8000, debug=True)