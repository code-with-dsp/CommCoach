import ollama
from pydantic import BaseModel, Field

class Metric(BaseModel):
    score : int = Field(...,ge =0, le =100)
    feedback : str

class EvaluationResult(BaseModel):
    Grammar: Metric
    Fluency: Metric
    Vocabulary: Metric
    Coherence: Metric
    Pronounciation_Clarity : Metric = Field(alias = "Pronounciation Clarity")
    Topic_Relevance: Metric = Field(alias = "Topic Relevence")
    Overall_Communication_Effectiveness : Metric = Field(alias = "Overall Communication Effectiveness")
    

def analyze_with_ollama(transcript, promptt,topic_name,audio_metrics):
    
    user_prompt = f"""Topic : {topic_name} 
    Audio Metrics : {audio_metrics}
    Transcript : {transcript}
    Evaluate the above transcript strictly according to the system instructions."""
    response = ollama.chat(
        model="qwen3:1.7b",
        messages=[{"role": "system", "content": promptt},
        	  {"role":"user","content":user_prompt}],
        think=True,
        format = EvaluationResult.model_json_schema(),

    )
    output = EvaluationResult.model_validate_json(response.message.content)

    
    return output



# if __name__ == "__main__":
#     transcript = "Uh, the future of work is, like, um, important, I think. So, work is, uh, gonna change, right? Like, people will work from home more. I mean, that’s, uh, good for some, but bad for, uh, others. People will have robots to work for them, I think. And then, um, maybe, uh, no one will have to work anymore? I don’t know, but it’s, uh, something we have to, like, figure out.But yeah, work will be, um, different, so people should, uh, get ready. That’s all I know, I guess."
#     topic = "The Future of Work"
#     prompt = f"""System Role: You are an expert articulation skills evaluator and grader. Your task is to evaluate the transcript based on the topic name : {topic}.

# Instructions:
# 1. Analyze the transcript below for Grammar, Fluency, Vocabulary, Coherence, and Topic Relevance.
# 2. Assign a score from 0 to 100 for each metric.
# 3. OUTPUT RULE: Provide the result ONLY as a raw JSON object. Do not include markdown formatting (like ```json), preambles, explanations, or post-script notes.

# Required JSON Structure:

#   "Grammar": 0,
#   "Fluency": 0,
#   "Vocabulary": 0,
#   "Coherence": 0,
#   "Topic Relevance": 0
# """

#     output_json = analyze_with_ollama(transcript, prompt,topic)
    
#     print(output_json)
