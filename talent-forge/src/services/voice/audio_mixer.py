from pathlib import Path

import numpy as np
from scipy.io import wavfile


class AudioMixer:
    @staticmethod
    def concatenate(audio_paths: list[Path], output_path: Path, gap_seconds: float = 0.5) -> Path:
        if not audio_paths:
            raise ValueError('No audio files to concatenate')
        combined = []
        sample_rate = None
        for path in audio_paths:
            sr, data = wavfile.read(str(path))
            if sample_rate is None:
                sample_rate = sr
            elif sr != sample_rate:
                raise ValueError(f'Sample rate mismatch: {sr} vs {sample_rate}')
            combined.append(data)
            gap_samples = int(gap_seconds * sr)
            combined.append(np.zeros(gap_samples, dtype=data.dtype))
        result = np.concatenate(combined)
        wavfile.write(str(output_path), sample_rate, result)
        return output_path
