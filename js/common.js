import { ROLE_ACCOUNT, STORAGE_KEY } from "./const.js";


// Hàm dùng chung để hiện thông báo nhỏ bằng Bootstrap Toast.
export function handleShowToast(title, message, time) {
  const toast = document.getElementById("liveToast");

  // Gắn tiêu đề thông báo.
  const titleToast = toast.querySelector(".me-auto");
  titleToast.innerHTML = title;

  // Định dạng thời gian theo kiểu Việt Nam.
  const timeContent = toast.querySelector("small");
  const options = {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false, // Định dạng 24 giờ
  };
  const formattedDate = time.toLocaleString("vi-VN", options);
  timeContent.innerHTML = formattedDate;

  // Gắn nội dung chính của thông báo.
  const content = toast.querySelector(".toast-body");
  content.innerHTML = message;

  // Dùng Bootstrap để mở toast trên màn hình.
  const toastBootstrap = bootstrap.Toast.getOrCreateInstance(toast);
  toastBootstrap.show();
}

// Hàm này tính tổng số lượng sản phẩm trong giỏ và hiện lên icon giỏ hàng.
export const renderCartCount = () => {
  // Nếu chưa có cart trong localStorage thì dùng mảng rỗng.
  const cart = JSON.parse(localStorage.getItem("cart")) || [];

  // reduce cộng dồn quantity của từng sản phẩm trong giỏ.
  const totalQuantity = cart.reduce((sum, item) => {
    return sum + item.quantity;
  }, 0);

  const cartCount = document.querySelector(".cart-count");
  if (cartCount) {
    cartCount.textContent = totalQuantity;
  }
};

// Hàm này dựng menu user trên header theo trạng thái đăng nhập.
export const initHeader = () => {
  const headerIconDiv = document.querySelector(".header-icon");
  if (!headerIconDiv) return;

  const userLogged = JSON.parse(localStorage.getItem(STORAGE_KEY.account));
  let isLoggedIn = false;
  let username = "";
  let role = "";

  if (userLogged) {
    // session là thời gian hết hạn đăng nhập, lưu bằng mili-giây.
    if (userLogged.session > Date.now()) {
      isLoggedIn = true;
      username = userLogged.username || userLogged.email;
      role = userLogged.role;
    } else {
      localStorage.removeItem(STORAGE_KEY.account);
    }
  }

  let dropdownHTML = "";
  if (isLoggedIn) {
    // Đã đăng nhập thì hiện tên user, nút đăng xuất và link admin nếu là admin.
    dropdownHTML = `
      <ul class="user-info">
        <li style="padding: 10px 16px; font-weight: 600; color: #e5a030; font-size: 14px; border-bottom: 1px solid #f0f0f0;">
          <i class="fa-solid fa-circle-user"></i> ${username}
        </li>
        ${
          role === ROLE_ACCOUNT.admin
            ? `
        <li><a href="admin.html"><i class="fa-solid fa-gear"></i> Quản trị</a></li>
        <li class="divider"></li>
        `
            : ""
        }
        <li class="signbtn"><a href="#" id="btn-logout"><i class="fa-solid fa-right-to-bracket"></i> Đăng xuất</a></li>
      </ul>
    `;
  } else {
    // Chưa đăng nhập thì hiện link đăng nhập và đăng ký.
    dropdownHTML = `
      <ul class="user-info">
        <li class="signbtn"><a href="./login-form.html"><i class="fa-solid fa-right-to-bracket"></i> Đăng nhập</a></li>
        <li class="signbtn"><a href="./signup-form.html"><i class="fa-solid fa-user-plus"></i> Đăng ký</a></li>
      </ul>
    `;
  }

  const existingUserInfo = headerIconDiv.querySelector(".user-info");
  if (existingUserInfo) {
    existingUserInfo.remove();
  }
  // Chèn menu mới vào cuối phần icon header.
  headerIconDiv.insertAdjacentHTML("beforeend", dropdownHTML);

  const userIcon = document.getElementById("user-icon");
  const userInfoMenu = headerIconDiv.querySelector(".user-info");

  if (userIcon && userInfoMenu) {
    userIcon.addEventListener("click", (e) => {
      e.stopPropagation(); // Ngăn sự kiện nổi bọt
      userInfoMenu.classList.toggle("show");
    });

    document.addEventListener("click", () => {
      userInfoMenu.classList.remove("show");
    });

    userInfoMenu.addEventListener("click", (e) => {
      e.stopPropagation();
    });
  }

  const btnLogout = document.getElementById("btn-logout");
  if (btnLogout) {
    btnLogout.addEventListener("click", (e) => {
      e.preventDefault();
      // Đăng xuất bằng cách xóa thông tin account khỏi localStorage.
      localStorage.removeItem(STORAGE_KEY.account);
      handleShowToast("Thông báo", "Đăng xuất thành công!", new Date());

      setTimeout(() => {
        window.location.href = "./index.html"; // Redirect về trang chủ
      }, 1000);
    });
  }
};
