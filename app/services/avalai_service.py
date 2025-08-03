# app/services/avalai_service.py
import httpx
from typing import List, Dict, Any, Optional, AsyncGenerator
import json
from ..core.config import settings

class AvalAIService:
    def __init__(self):
        self.api_key = settings.AVALAI_API_KEY
        self.base_url = settings.AVALAI_BASE_URL
        self.default_model = settings.DEFAULT_MODEL

    async def chat_completion(
        self,
        messages: List[Dict[str, str]],
        model: str = None,
        temperature: float = 1.0,
        max_tokens: Optional[int] = None,
        stream: bool = False,
        top_p: float = 1.0,
        presence_penalty: float = 0.0,
        frequency_penalty: float = 0.0,
        stop: Optional[List[str]] = None,
        tools: Optional[List[Dict]] = None,
        tool_choice: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Send chat completion request to AvalAI API
        """
        if not model:
            model = self.default_model

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }

        payload = {
            "model": model,
            "messages": messages,
            "temperature": temperature,
            "top_p": top_p,
            "stream": stream,
            "presence_penalty": presence_penalty,
            "frequency_penalty": frequency_penalty
        }

        if max_tokens is not None:
            payload["max_tokens"] = max_tokens
        
        if stop:
            payload["stop"] = stop
        
        if tools:
            payload["tools"] = tools
        
        if tool_choice:
            payload["tool_choice"] = tool_choice

        async with httpx.AsyncClient(timeout=60.0) as client:
            try:
                response = await client.post(
                    f"{self.base_url}/chat/completions",
                    headers=headers,
                    json=payload
                )
                response.raise_for_status()
                
                if stream:
                    return await self._handle_stream_response(response)
                else:
                    data = response.json()
                    return {
                        "content": data["choices"][0]["message"]["content"],
                        "usage": data.get("usage"),
                        "model": data.get("model"),
                        "finish_reason": data["choices"][0].get("finish_reason")
                    }

            except httpx.HTTPStatusError as e:
                raise Exception(f"AvalAI API error: {e.response.status_code} - {e.response.text}")
            except httpx.RequestError as e:
                raise Exception(f"Request error: {str(e)}")
            except Exception as e:
                raise Exception(f"Unexpected error: {str(e)}")

    async def _handle_stream_response(self, response: httpx.Response) -> Dict[str, Any]:
        """
        Handle streaming response from AvalAI API
        """
        content = ""
        usage = None
        model = None
        finish_reason = None

        async for line in response.aiter_lines():
            if line.startswith("data: "):
                data_str = line[6:]  # Remove "data: " prefix
                if data_str.strip() == "[DONE]":
                    break
                
                try:
                    data = json.loads(data_str)
                    if "choices" in data and data["choices"]:
                        delta = data["choices"][0].get("delta", {})
                        if "content" in delta:
                            content += delta["content"]
                        
                        finish_reason = data["choices"][0].get("finish_reason")
                    
                    if "usage" in data:
                        usage = data["usage"]
                    
                    if "model" in data:
                        model = data["model"]
                        
                except json.JSONDecodeError:
                    continue

        return {
            "content": content,
            "usage": usage,
            "model": model,
            "finish_reason": finish_reason
        }

    async def stream_chat_completion(
        self,
        messages: List[Dict[str, str]],
        model: str = None,
        temperature: float = 1.0,
        max_tokens: Optional[int] = None,
        **kwargs
    ) -> AsyncGenerator[str, None]:
        """
        Stream chat completion response
        """
        if not model:
            model = self.default_model

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }

        payload = {
            "model": model,
            "messages": messages,
            "temperature": temperature,
            "stream": True,
            **kwargs
        }

        if max_tokens is not None:
            payload["max_tokens"] = max_tokens

        async with httpx.AsyncClient(timeout=60.0) as client:
            try:
                async with client.stream(
                    "POST",
                    f"{self.base_url}/chat/completions",
                    headers=headers,
                    json=payload
                ) as response:
                    response.raise_for_status()
                    
                    async for line in response.aiter_lines():
                        if line.startswith("data: "):
                            data_str = line[6:]  # Remove "data: " prefix
                            if data_str.strip() == "[DONE]":
                                break
                            
                            try:
                                data = json.loads(data_str)
                                if "choices" in data and data["choices"]:
                                    delta = data["choices"][0].get("delta", {})
                                    if "content" in delta:
                                        yield delta["content"]
                            except json.JSONDecodeError:
                                continue

            except httpx.HTTPStatusError as e:
                raise Exception(f"AvalAI API error: {e.response.status_code} - {e.response.text}")
            except httpx.RequestError as e:
                raise Exception(f"Request error: {str(e)}")

    async def get_available_models(self) -> List[str]:
        """
        Get list of available models (if AvalAI provides this endpoint)
        """
        # This is a placeholder - implement if AvalAI provides a models endpoint
        return ["gpt-4o", "gpt-3.5-turbo", "claude-3-sonnet","gemma-3-27b-it"]