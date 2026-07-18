// File này cấu hình Firebase và export các hàm dùng chung cho các file JS khác.
// initializeApp dùng để khởi tạo app Firebase.
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.12.1/firebase-app.js";

// Các hàm bên dưới dùng cho chức năng đăng nhập Google.
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
} from "https://www.gstatic.com/firebasejs/12.12.1/firebase-auth.js";

// Các hàm bên dưới dùng để thêm, đọc, sửa, xóa dữ liệu trong Firestore.
import {
  collection,
  doc,
  setDoc,
  getFirestore,
  addDoc,
  query,
  getDocs,
  where,
  orderBy,
  deleteDoc,
  updateDoc,
  onSnapshot,
  getDoc,
} from "https://www.gstatic.com/firebasejs/12.12.1/firebase-firestore.js";

// Thông tin kết nối tới project Firebase của website.
const firebaseConfig = {
  apiKey: "AIzaSyBZhaI7tk704sHI2c0foZWWntVPyGSgQAY",
  authDomain: "mhoa-mindxproject.firebaseapp.com",
  projectId: "mhoa-mindxproject",
  storageBucket: "mhoa-mindxproject.firebasestorage.app",
  messagingSenderId: "980134646204",
  appId: "1:980134646204:web:01606d6596a8319e1c1bb9",
};

// Khởi tạo Firebase app, auth và database.
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Export để các file khác import lại, tránh phải cấu hình Firebase nhiều lần.
export {
  auth,
  signInWithPopup,
  GoogleAuthProvider,
  collection,
  doc,
  setDoc,
  addDoc,
  getDocs,
  query,
  where,
  orderBy,
  deleteDoc,
  updateDoc,
  onSnapshot,
  db,
  getDoc,
};


