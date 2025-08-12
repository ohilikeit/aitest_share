
import os
import openai
from typing import List

class LLMService:
    def __init__(self):
        self.api_key = os.getenv("OPENAI_API_KEY")
        if not self.api_key:
            raise ValueError("OPENAI_API_KEY environment variable not set.")
        openai.api_key = self.api_key

    def _chunk_text(self, text: str, max_length: int = 1000) -> List[str]:
        """
        긴 텍스트를 고정된 최대 길이에 따라 청크로 나눕니다.
        단어 경계를 고려하지 않고 단순히 잘라냅니다.
        """
        chunks = []
        for i in range(0, len(text), max_length):
            chunks.append(text[i:i + max_length])
        return chunks

    def _build_prompt(self, text_chunk: str) -> str:
        """
        LLM에 전달할 프롬프트를 구성합니다.
        """
        prompt = f"다음 텍스트를 요약해주세요:

{text_chunk}

요약:"
        return prompt

    def summarize_text(self, text: str) -> str:
        """
        주어진 텍스트를 요약합니다. 텍스트가 길 경우 청크로 나누어 처리합니다.
        """
        if len(text) > 1000: # 임의의 긴 텍스트 기준
            chunks = self._chunk_text(text)
            summaries = []
            for chunk in chunks:
                prompt = self._build_prompt(chunk)
                try:
                    response = openai.Completion.create(
                        model="text-davinci-003", # 구형 모델 사용
                        prompt=prompt,
                        max_tokens=150,
                        n=1,
                        stop=None,
                        temperature=0.7,
                    )
                    summaries.append(response.choices[0].text.strip())
                except Exception as e:
                    print(f"Error summarizing chunk: {e}")
                    summaries.append("") # 에러 발생 시 빈 문자열 추가
            
            # 모든 요약을 다시 합쳐서 최종 요약
            final_summary_prompt = "다음 요약들을 종합하여 하나의 최종 요약을 만들어주세요:

" + "\n\n".join(summaries) + "\n\n최종 요약:"
            try:
                final_response = openai.Completion.create(
                    model="text-davinci-003",
                    prompt=final_summary_prompt,
                    max_tokens=300,
                    n=1,
                    stop=None,
                    temperature=0.7,
                )
                return final_response.choices[0].text.strip()
            except Exception as e:
                print(f"Error creating final summary: {e}")
                return "요약 생성 중 오류가 발생했습니다."
        else:
            prompt = self._build_prompt(text)
            try:
                response = openai.Completion.create(
                    model="text-davinci-003",
                    prompt=prompt,
                    max_tokens=300,
                    n=1,
                    stop=None,
                    temperature=0.7,
                )
                return response.choices[0].text.strip()
            except Exception as e:
                print(f"Error summarizing text: {e}")
                return "요약 생성 중 오류가 발생했습니다."

