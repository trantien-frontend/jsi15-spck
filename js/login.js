import { GoogleAuthProvider, auth, signInWithPopup } from "./config.js";
import {
  REGEX_PASSWORD,
  REGEX_EMAIL,
  ROLE_ACCOUNT,
  STORAGE_KEY,
} from "./const.js";
import { handleShowToast, initHeader } from "./common.js";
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

const btnGoogle = document.querySelector("#btn-google");
// Provider là đối tượng cho Firebase biết mình muốn đăng nhập bằng Google.
const provider = new GoogleAuthProvider();


const userLogged = JSON.parse(localStorage.getItem(STORAGE_KEY.account));

// Nếu đã đăng nhập và phiên còn hạn thì không cần ở lại trang login.
if (userLogged && userLogged.session > Date.now()) {
  window.location.href = "./index.html";
}

initHeader();

if (btnGoogle) {
  btnGoogle.addEventListener("click", async () => {
    try {
      // Mở popup Google bằng Firebase Authentication.
      const result = await signInWithPopup(auth, provider);
      // result.user chứa thông tin tài khoản Google vừa đăng nhập.
      const user = result.user;
      const now = new Date();

      // Lưu phiên đăng nhập vào localStorage để các trang khác nhận biết user.
      localStorage.setItem(
        STORAGE_KEY.account,
        JSON.stringify({
          id: user.uid,
          username: user.displayName || user.email,
          email: user.email,
          avartar: user.photoURL || "",
          role: ROLE_ACCOUNT.user,
          session: now.getTime() + 7 * 24 * 60 * 60 * 1000,
        }),
      );

      handleShowToast("Login", "Login successful with Google!", new Date());

      // Chờ toast hiện một chút rồi chuyển về trang chủ.
      setTimeout(() => {
        window.location.href = "./index.html";
      }, 800);
    } catch (exception) {
      console.log(exception);
      handleShowToast("Login", "Google login failed", new Date());
    }
  });
}

const formLogin = document.querySelector("#login-form");
formLogin.addEventListener("submit", async (event) => {
  event.preventDefault(); // Ngăn trình duyệt reload trang khi submit

  // FormData giúp lấy dữ liệu từ các input trong form.
  const formData = new FormData(formLogin);

  const inputEmail = formData.get("email").trim();
  const inputPassword = formData.get("password").trim();

  // Kiểm tra email đúng định dạng trước khi truy vấn database.
  if (!REGEX_EMAIL.test(inputEmail)) {
    handleShowToast("Email", "Email invalid format", new Date());
    return;
  }

  // Kiểm tra mật khẩu đúng định dạng trước khi so sánh với database.
  if (!REGEX_PASSWORD.test(inputPassword)) {
    handleShowToast("Password", "Password invalid format", new Date());
    return;
  }

  // Tìm trong collection users tài khoản có email trùng với email nhập vào.
  const userRef = collection(db, "users");
  const q = query(userRef, where("email", "==", inputEmail));
  const snapshot = await getDocs(q);

  let isValidAccount = false; // Biến cờ xác định đăng nhập đúng hay sai

  snapshot.forEach((docItem) => {
    const { username, email, password, role, avartar } = docItem.data();

    if (email === inputEmail && password === inputPassword) {
      isValidAccount = true;
      const now = new Date();

      // Nếu đúng email và mật khẩu thì lưu thông tin đăng nhập trong 7 ngày.
      localStorage.setItem(
        STORAGE_KEY.account,
        JSON.stringify({
          id: docItem.id,
          username,
          email,
          password,
          role,
          avartar,
          session: now.getTime() + 7 * 24 * 60 * 60 * 1000,
        }),
      );
      return;
    }
  });

  if (!isValidAccount) {
    // Nếu không tìm được tài khoản hợp lệ thì báo lỗi và không chuyển trang.
    handleShowToast("Login", "Invalid email or password", new Date());
    return;
  }

  handleShowToast("Login", "Login successful", new Date());
  formLogin.reset(); // Reset trống các ô nhập liệu
  window.location.href = "./index.html"; // Chuyển về trang chủ
});
