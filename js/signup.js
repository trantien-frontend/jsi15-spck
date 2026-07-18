import {
  collection,
  doc,
  setDoc,
  db,
  addDoc,
  getDocs,
  query,
  where,
} from "./config.js";

import {
  REGEX_PASSWORD,
  REGEX_EMAIL,
  ROLE_ACCOUNT,
  STORAGE_KEY,
} from "./const.js";
import { handleShowToast, initHeader } from "./common.js";

const registerForm = document.querySelector("#signup-form");
const userLogged = JSON.parse(localStorage.getItem(STORAGE_KEY.account));


// Nếu đã đăng nhập thì chuyển về trang chủ, tránh đăng ký thêm khi đang có phiên.
if (userLogged && userLogged.session > Date.now()) {
  window.location.href = "./index.html";
}

initHeader();

registerForm.addEventListener("submit", async (e) => {
  // Chặn reload trang để JavaScript tự xử lý đăng ký.
  e.preventDefault();

  // FormData lấy dữ liệu từ các input có name trong form.
  const formData = new FormData(registerForm);

  const email = formData.get("email").trim();
  const password = formData.get("password").trim();
  const confirmPassword = formData.get("confirm-password").trim();

  // Kiểm tra dữ liệu nhập vào
  if (!REGEX_EMAIL.test(email)) {
    handleShowToast("Email", "Email invalid format", new Date());
    return;
  }

  // Kiểm tra password theo regex trong const.js.
  if (!REGEX_PASSWORD.test(password)) {
    handleShowToast("Password", "Mật khẩu không đúng định dạng", new Date());
    return;
  }

  // So sánh mật khẩu nhập lại với mật khẩu chính.
  if (confirmPassword !== password) {
    handleShowToast("Password", "Mật khẩu xác nhận không khớp", new Date());
    return;
  }

  try {
    // Lấy dữ liệu user theo email
    const userRef = collection(db, "users");
    const q = query(userRef, where("email", "==", email));
    const snapshot = await getDocs(q);

    // Nếu email đã tồn tại trong database thì không tạo tài khoản mới.
    if (!snapshot.empty) {
      handleShowToast("Error", "Account already existed", new Date());
      return;
    }

    // Tạo dữ liệu tài khoản mới
    // addDoc tự tạo id document mới trong collection users.
    await addDoc(collection(db, "users"), {
      username: formData.get("username"),
      email: email,
      password: password,
      avartar: formData.get("avatar.com"),
      role: ROLE_ACCOUNT.user,
    });

    registerForm.reset();
    handleShowToast("Success", "Register account successfull !!!", new Date());
  } catch (error) {
    console.error(error);
  }
});
