import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBvTdnc-VSBrmF2bRzDq_Z7W73FA6lH8do",
  authDomain: "software-pos-43626.firebaseapp.com",
  projectId: "software-pos-43626",
  storageBucket: "software-pos-43626.appspot.com",
  messagingSenderId: "466175177930",
  appId: "1:466175177930:web:fcf2f49ee2161ce1ba3033",
  measurementId: "G-XMW1P8RZJM"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);