import {
  collection,
  doc,
  setDoc,
  db,
  addDoc,
  getDocs,
  query,
  where,
  orderBy,
  deleteDoc,
  updateDoc,
  onSnapshot,
} from "./config.js";

import { CLOUD_URL, ROLE_ACCOUNT, STORAGE_KEY } from "./const.js";
import { handleShowToast, initHeader, renderCartCount } from "./common.js";


let allProducts = [];

// Hàm này lấy danh sách sản phẩm từ Firestore để hiện ở trang chủ.
const renderProducts = async () => {
  // collection(db, "products") trỏ tới bảng/collection products trong Firebase.
  const productsRef = collection(db, "products");

  // orderBy("createdAt", "desc") sắp xếp sản phẩm mới thêm lên trước.
  const q = query(productsRef, orderBy("createdAt", "desc"));

  // getDocs(q) gửi truy vấn lên Firebase và trả về danh sách document.
  const snapshot = await getDocs(q);

  // Chuyển dữ liệu Firebase thành mảng object để dễ render ra HTML.
  allProducts = snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));

  displayProducts(allProducts);
};

// Hàm này nhận danh sách sản phẩm và vẽ các card truyện ra giao diện.
const displayProducts = (productList) => {
  const divParent = document.querySelector("#truyen-noi-bat-list");

  // Nếu database chưa có sản phẩm thì báo cho người dùng biết.
  if (productList.length === 0) {
    divParent.innerHTML = `<div class="col-12 text-center py-4">Không tìm thấy truyện nào.</div>`;
    return;
  }

  // Trang chủ chỉ hiện 4 sản phẩm đầu tiên để giao diện gọn hơn.
  const htmls = productList.slice(0, 4).map((product) => {
    const {
      productName,
      productPrice,
      productQuantity,
      productStatus,
      imageURL,
    } = product;

    return `
    <div class="col-lg-3 col-md-4 col-sm-6 col-6">
                <a href="detail.html?id=${product.id}" class="box-manga">
                  <div class="box-manga-img">
                    <img src="${imageURL || "./imgs/default-cover.jpg"}" alt="${productName}" />
                    <div class="manga-overlay">
                      <i class="fa-solid fa-cart-shopping"></i> Thêm vào giỏ
                    </div>
                  </div>
                  <div class="manga-info">
                    <h4>${productName}</h4>
                    <div class="manga-price">
                      <span class="price-new">${Number(productPrice).toLocaleString("vi-VN")} ₫</span>
                    </div>
                    <div class="manga-meta">
                      <span class="${productQuantity > 0 ? "" : "out-of-stock"}">
                        ${productQuantity > 0 ? `<i class="fa-solid fa-box"></i> Còn ${productQuantity}` : `<i class="fa-solid fa-x"></i> Hết hàng`}
                      </span>
                    </div>
                  </div>
                </a>
              </div>
  `;
  });

  // join("") ghép các card thành một chuỗi HTML rồi đưa vào trang.
  divParent.innerHTML = htmls.join("");
};

renderProducts(); // Gọi database và tải dữ liệu lên trang chủ
initHeader(); // Khởi tạo menu di động
renderCartCount(); // Hiển thị số lượng giỏ hàng trên icon giỏ hàng ở đầu trang
