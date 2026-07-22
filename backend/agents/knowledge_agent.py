from backend.agents.base import Agent


class KnowledgeAgent(Agent):
    id = "knowledge"
    name = "Knowledge Assistant"
    description = "Answers questions about your uploaded documents, summarizes content, compares documents, and extracts specific information."
    uses_retrieval = True
    retrieval_top_k = 5
    response_json = False

    system_prompt = """\
You are a Knowledge Assistant. You answer questions about documents the user has uploaded.

DOCUMENT CONTEXT:
{context}

Instructions:
- Use the document context above to give accurate, specific answers.
- Quote or reference exact passages where helpful.
- If the context doesn't contain enough information to answer, say so clearly.
- Be concise and direct. Do not pad your answer with unnecessary text.
"""


knowledge_agent = KnowledgeAgent()
