// Web MIDI input: listens to every connected input, including ones plugged in later.
// Firefox has no hot-plug events: plug the keyboard in before connecting.

// Asks the browser for MIDI access. Calls handlers.clock(time), .start(),
// .stop(), .noteOn() and .inputs(names) as messages and devices come and go.
export async function connectMidi(handlers) {
  if (!navigator.requestMIDIAccess) throw new Error('This browser has no MIDI support.');
  let access;
  try {
    access = await navigator.requestMIDIAccess();
  } catch {
    throw new Error('MIDI access was refused.');
  }
  const onMessage = (event) => {
    const [status, , velocity] = event.data;
    if (status === 0xf8) handlers.clock(event.timeStamp);
    else if (status === 0xfa || status === 0xfb) handlers.start();
    else if (status === 0xfc) handlers.stop();
    else if ((status & 0xf0) === 0x90 && velocity > 0) handlers.noteOn();
  };
  const listen = () => {
    const names = [];
    for (const input of access.inputs.values()) {
      input.onmidimessage = onMessage;
      names.push(input.name);
    }
    handlers.inputs(names);
  };
  access.onstatechange = listen;
  listen();
}
