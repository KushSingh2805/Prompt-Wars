import asyncio
from pathlib import Path

import numpy as np
from scipy.io import wavfile

from src.core.config import Settings


class TTSEngine:
    def __init__(self, settings: Settings | None = None, output_dir: Path | None = None):
        if settings is None:
            settings = Settings()
        self.model_name = settings.tts_model
        self.output_dir = output_dir or Path('data/audio')
        self.output_dir.mkdir(parents=True, exist_ok=True)
        self._model = None

    def _load_model(self):
        if self._model is None:
            from TTS.api import TTS
            self._model = TTS(model_name=self.model_name, progress_bar=False)
        return self._model

    async def synthesize(self, text: str, voice_id: str = 'default') -> Path:
        safe_name = ''.join(c if c.isalnum() or c in '-_' else '_' for c in voice_id)
        output_path = self.output_dir / f'{safe_name}.wav'
        loop = asyncio.get_event_loop()
        tts = self._load_model()
        audio = await loop.run_in_executor(None, lambda: tts.tts(text=text))
        audio_array = np.array(audio, dtype=np.float32)
        audio_int16 = (audio_array * 32767).astype(np.int16)
        wavfile.write(str(output_path), 22050, audio_int16)
        return output_path
