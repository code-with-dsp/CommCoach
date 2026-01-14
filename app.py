import sys
from client import transcribe_audio
from llm import analyze_with_ollama

if __name__ == "__main__":
    if len(sys.argv) != 3:
        print("Usage: python process_audio.py <audio_file> <topic>")
        sys.exit(1)

    audio_file = sys.argv[1]
    topic = sys.argv[2]
    print(audio_file)
    # Get transcript from ASR
    output = transcribe_audio(audio_file)
    transcript = output.get('transcription')
    #print(transcript)
    if transcript is None:
        print("Failed to transcribe audio")
        sys.exit(1)

    # Read prompt template
    with open('system_prompt.txt', 'r') as f:
        sys_prompt= f.read()
    
    
    
    #print(prompt)
    # Analyze with LLM
    result = analyze_with_ollama(transcript, sys_prompt,topic)

    # Print result as JSON
    print(result.model_dump_json())
