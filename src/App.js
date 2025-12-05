import React from 'react';
import './App.css';

import firebase from 'firebase/compat/app';
import 'firebase/compat/firestore';
import 'firebase/compat/auth';

import { useAuthState } from 'react-firebase-hooks/auth';
import { useCollectionData } from 'react-firebase-hooks/firestore';

firebase.initializeApp({
  apiKey: "AIzaSyDKUrK3BrwP9-V-GgJOEG49I9nD04ZXHO4",
  authDomain: "veil-f43e9.firebaseapp.com",
  projectId: "veil-f43e9",
  storageBucket: "veil-f43e9.appspot.com",
  messagingSenderId: "36462315174",
  appId: "1:36462315174:web:f0fb8bce655653029c9667",
  measurementId: "G-NS8DT1HN1H"
});

const auth = firebase.auth();
const firestore = firebase.firestore();

const morseCodeMap = {
  'a': '.-', 'b': '-...', 'c': '-.-.', 'd': '-..', 'e': '.', 'f': '..-.', 'g': '--.',
  'h': '....', 'i': '..', 'j': '.---', 'k': '-.-', 'l': '.-..', 'm': '--', 'n': '-.',
  'o': '---', 'p': '.--.', 'q': '--.-', 'r': '.-.', 's': '...', 't': '-', 'u': '..-',
  'v': '...-', 'w': '.--', 'x': '-..-', 'y': '-.--', 'z': '--..', '1': '.----',
  '2': '..---', '3': '...--', '4': '....-', '5': '.....', '6': '-....', '7': '--...',
  '8': '---..', '9': '----.', '0': '-----', ' ': '/'
};

const morseToTextMap = {
  '.-': 'a', '-...': 'b', '-.-.': 'c', '-..': 'd', '.': 'e', '..-.': 'f', '--.': 'g',
  '....': 'h', '..': 'i', '.---': 'j', '-.-': 'k', '.-..': 'l', '--': 'm', '-.': 'n',
  '---': 'o', '.--.': 'p', '--.-': 'q', '.-.': 'r', '...': 's', '-': 't', '..-': 'u',
  '...-': 'v', '.--': 'w', '-..-': 'x', '-.--': 'y', '--..': 'z', '.----': '1',
  '..---': '2', '...--': '3', '....-': '4', '.....': '5', '-....': '6', '--...': '7',
  '---..': '8', '----.': '9', '-----': '0', '/': ' '
};

const textToMorse = (text) => {
  return text.toLowerCase().split('').map(char => morseCodeMap[char] || '').join(' ');
};

const morseToText = (morse) => {
  return morse.split(' ').map(code => morseToTextMap[code] || '').join('');
};

function App() {
  const [user] = useAuthState(auth);
  const [lastSignedOutUser, setLastSignedOutUser] = React.useState('');
  const [showMorse, setShowMorse] = React.useState(true);

  const handleSignOut = () => {
    if (user) {
      setLastSignedOutUser(user.displayName || user.email);
    }
  };

  const toggleMorseCode = () => {
    setShowMorse(!showMorse);
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>Veil</h1>
        {lastSignedOutUser && <p>{lastSignedOutUser} has signed out.</p>}
        
        {user && (
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <button onClick={toggleMorseCode} style={{ marginLeft: '10px', marginRight: '10px' }}>
              {showMorse ? 'Plain Text' : 'Morse Code'}
            </button>
            <SignOut onSignOut={handleSignOut} />
          </div>
        )}
      </header>

      <section>
        {user ? <ChatRoom showMorse={showMorse} /> : <SignIn />}
      </section>
    </div>
  );
}


function SignIn() {
  const signInWithGoogle = () => {
    const provider = new firebase.auth.GoogleAuthProvider();
    auth.signInWithPopup(provider);
  };

  return <button onClick={signInWithGoogle}>Sign In</button>;
}

function SignOut({ onSignOut }) {
  const deleteMessages = () => {
    const messagesRef = firestore.collection('messages');
    messagesRef.get().then((querySnapshot) => {
      querySnapshot.forEach((doc) => {
        doc.ref.delete();
      });
    });
  };

  return auth.currentUser && (
    <button onClick={() => { auth.signOut().then(onSignOut); deleteMessages(); }}>Sign Out</button>
  );
}

function ChatRoom({ showMorse }) {
  const scrollToBottom = React.useRef();
  const messagesRef = firestore.collection('messages');
  const query = messagesRef.orderBy('createdAt').limit(25);

  const [messages] = useCollectionData(query, { idField: 'id' });

  const [formValue, setFormValue] = React.useState('');

  const sendMessage = async (e) => {
    e.preventDefault();

    const { uid, photoURL } = auth.currentUser;

    const morseMessage = textToMorse(formValue); // Encrypt message with Morse code

    await messagesRef.add({
      text: morseMessage,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      uid,
      photoURL
    });

    setFormValue('');
    scrollToBottom.current.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <>
      <main>
        {messages && messages.map(msg => <ChatMessage key={msg.id} message={msg} showMorse={showMorse} />)}
        <div ref={scrollToBottom}></div>
      </main>

      <form onSubmit={sendMessage}>
        <input value={formValue} onChange={(e) => setFormValue(e.target.value)} placeholder="Send Message" />
        <button type="submit">Send</button>
      </form>
    </>
  );
}

function ChatMessage({ message, showMorse }) {
  const { text, uid, photoURL, createdAt } = message;
  const messageClass = uid === auth.currentUser.uid ? 'sent' : 'received';

  const [displayText, setDisplayText] = React.useState(showMorse ? text : morseToText(text)); // Display based on global state

  React.useEffect(() => {
    setDisplayText(showMorse ? text : morseToText(text)); // Update display when global state changes
  }, [showMorse, text]);

  // Format the timestamp
  const formatTimestamp = (timestamp) => {
    if (!timestamp) return '';
    const date = new Date(timestamp.toDate());
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); // e.g., "12:34 PM"
  };

  return (
    <div className={`message ${messageClass}`}>
      <img src={photoURL} alt="User" />
      <p>{displayText}</p> {/* Display Morse code or plain text based on global state */}
      <span className="timestamp">{formatTimestamp(createdAt)}</span> {/* Display timestamp */}
    </div>
  );
}

export default App;