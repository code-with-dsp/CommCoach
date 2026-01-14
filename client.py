import requests

def transcribe_audio(audio_path):
    """
    Call the ASR server to transcribe an audio file.

    Args:
        audio_path (str): Path to the audio file.

    Returns:
        str: The transcribed text, or None if error.
    """
    url = 'http://localhost:5000/transcribe'
    data = {'audio_path': audio_path}

    try:
        response = requests.post(url, json=data)
        if response.status_code == 200:
            result = response.json()
            return result
        else:
            print(f"Error: {response.json().get('error')}")
            return None
    except requests.exceptions.RequestException as e:
        print(f"Request failed: {e}")
        return None


if __name__ == '__main__':
	output = transcribe_audio('recordings/daily routine of my life.mp3')
	transcript = output.get('segment')
	print(transcript)
