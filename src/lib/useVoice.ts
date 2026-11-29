import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { useState } from 'react';
import i18n from '../i18n';
import { transcribe } from './aiClient';
import { getErrorMessage } from './errors';

const OPTIONS = { ...RecordingPresets.HIGH_QUALITY, numberOfChannels: 1, bitRate: 64000 };

// Record a short voice note and turn it into text (Whisper).
export function useVoiceInput(onText: (text: string) => void) {
  const recorder = useAudioRecorder(OPTIONS);
  const state = useAudioRecorderState(recorder, 250);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const start = async () => {
    setError(null);
    try {
      const perm = await requestRecordingPermissionsAsync();
      if (!perm.granted) {
        setError(i18n.t('voice.permission', 'Allow microphone access in Settings to log by voice.'));
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
    } catch (e) {
      setError(getErrorMessage(e));
    }
  };

  const stop = async () => {
    try {
      await recorder.stop();
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => {});
      const uri = recorder.uri;
      if (!uri) return;
      setBusy(true);
      const text = await transcribe(uri);
      if (text) onText(text);
      else setError(i18n.t('voice.empty', "We didn't catch that. Try again a little closer to the microphone."));
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return {
    recording: state.isRecording,
    seconds: Math.floor(state.durationMillis / 1000),
    busy,
    error,
    start,
    stop,
    toggle: () => (state.isRecording ? stop() : start()),
  };
}
