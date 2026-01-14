import os
# Disable GPU usage - force CPU only
os.environ["CUDA_VISIBLE_DEVICES"] = ""

from flask import Flask, request, jsonify
import nemo.collections.asr as nemo_asr
import torch

app = Flask(__name__)

# Global model variable
asr_model = None

def load_model():
    global asr_model
    if asr_model is None:
        device = torch.device("cpu")
        print("Loading Parakeet model...")
        asr_model = nemo_asr.models.ASRModel.from_pretrained(model_name="nvidia/parakeet-tdt-0.6b-v2", map_location=device)
        #asr_model = nemo_asr.models.EncDecRNNTBPEModel.from_pretrained(model_name="nvidia/parakeet-rnnt-1.1b", map_location=device)
        asr_model = asr_model.to(device)
        print("Model loaded successfully.")
    return asr_model

@app.route('/transcribe', methods=['POST'])
def transcribe():
    if 'audio_path' not in request.json:
        return jsonify({'error': 'audio_path is required'}), 400

    audio_path = request.json['audio_path']

    if not os.path.exists(audio_path):
        return jsonify({'error': f'Audio file {audio_path} not found'}), 404

    try:
        model = load_model()
        print(f"Transcribing {audio_path}...")
        output = model.transcribe([audio_path],timestamps=True)
        segment = output[0].timestamp['segment']
        transcription = output[0].text
        

        return jsonify({'segment': segment,'transcription':transcription})

    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    load_model()  
    app.run(host='0.0.0.0', port=5000, debug=False)
