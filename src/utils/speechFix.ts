/**
 * Speech Synthesis Chrome/Safari Garbage Collection and 15-second Timeout Fixes.
 * 
 * Under Webkit and Blink (Chrome, Safari, Edge, Opera), the SpeechSynthesisUtterance
 * object can be garbage collected mid-speech, causing speech to cut off prematurely.
 * Additionally, Chrome has a bug where speech synthesis silently stops after 15 seconds.
 * 
 * This module patches `window.speechSynthesis` globally on load to prevent these issues.
 */

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  const nativeSpeak = window.speechSynthesis.speak.bind(window.speechSynthesis);
  const nativeCancel = window.speechSynthesis.cancel.bind(window.speechSynthesis);

  // Global list of active utterances to prevent garbage collection
  (window as any)._activeUtterances = (window as any)._activeUtterances || [];
  let speechKeepAliveInterval: any = null;

  window.speechSynthesis.speak = (utterance: SpeechSynthesisUtterance) => {
    // 1. Store the utterance in a global list to prevent garbage collection
    (window as any)._activeUtterances.push(utterance);

    // Save existing event listeners
    const originalOnEnd = utterance.onend;
    const originalOnError = utterance.onerror;

    const cleanup = () => {
      const idx = (window as any)._activeUtterances.indexOf(utterance);
      if (idx > -1) {
        (window as any)._activeUtterances.splice(idx, 1);
      }
      if ((window as any)._activeUtterances.length === 0 && speechKeepAliveInterval) {
        clearInterval(speechKeepAliveInterval);
        speechKeepAliveInterval = null;
      }
    };

    utterance.onend = function (e) {
      cleanup();
      if (originalOnEnd) {
        originalOnEnd.call(this, e);
      }
    };

    utterance.onerror = function (e) {
      cleanup();
      if (originalOnError) {
        originalOnError.call(this, e);
      }
    };

    // 2. Setup periodic pause/resume keep-alive interval to bypass the 15-second silent cutoff bug
    if (!speechKeepAliveInterval) {
      speechKeepAliveInterval = setInterval(() => {
        if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
          // Temporarily pause and resume to tickle the speech engine and prevent timeout
          window.speechSynthesis.pause();
          window.speechSynthesis.resume();
        } else if (!window.speechSynthesis.speaking) {
          clearInterval(speechKeepAliveInterval);
          speechKeepAliveInterval = null;
        }
      }, 8000); // Check every 8 seconds (well below the 15s limit)
    }

    // Call the original native speech synthesizer
    nativeSpeak(utterance);
  };

  window.speechSynthesis.cancel = () => {
    if (speechKeepAliveInterval) {
      clearInterval(speechKeepAliveInterval);
      speechKeepAliveInterval = null;
    }
    (window as any)._activeUtterances = [];
    nativeCancel();
  };
}

export {};
