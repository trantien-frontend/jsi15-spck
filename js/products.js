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

// Hàm này lấy toàn bộ sản phẩm để trang danh sách có thể tìm kiếm và lọc.
const renderProducts = async () => {
  // Tạo đường dẫn tới collection products trong Firestore.
  const productsRef = collection(db, "products");

  // Sắp xếp sản phẩm mới thêm lên đầu danh sách.
  const q = query(productsRef, orderBy("createdAt", "desc"));

  // Lấy dữ liệu sản phẩm từ Firebase.
  const snapshot = await getDocs(q);

  // Lưu lại toàn bộ sản phẩm vào biến allProducts để dùng khi lọc.
  allProducts = snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));

  // Đọc tham số trên URL, ví dụ products.html?genre=Action.
  const params = new URLSearchParams(window.location.search);
  const genreFromUrl = params.get("genre");
  if (genreFilter && genreFromUrl) {
    genreFilter.value = genreFromUrl;
  }

  filterProducts();
};

// Hàm này vẽ danh sách sản phẩm ra khu vực #truyen-noi-bat-list.
const displayProducts = (productList) => {
  const divParent = document.querySelector("#truyen-noi-bat-list");

  // Khi tìm kiếm/lọc không có kết quả thì hiện thông báo này.
  if (productList.length === 0) {
    divParent.innerHTML = `<div class="col-12 text-center py-4">Không tìm thấy truyện nào.</div>`;
    return;
  }

  // map() duyệt từng sản phẩm và tạo HTML card tương ứng.
  const htmls = productList.map((product) => {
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

  // Đưa toàn bộ card sản phẩm vào trong trang.
  divParent.innerHTML = htmls.join("");
};

const searchInput = document.querySelector("#product-search-input");
const genreFilter = document.querySelector("#product-genre-filter");

const filterProducts = () => {
  // Lấy từ khóa tìm kiếm, trim() để bỏ khoảng trắng thừa hai đầu.
  const keyword = searchInput ? searchInput.value.toLowerCase().trim() : "";
  // Lấy thể loại đang chọn ở dropdown.
  const selectedGenre = genreFilter ? genreFilter.value : "";

  const filteredProducts = allProducts.filter((product) => {
    // Kiểm tra tên truyện hoặc tác giả có chứa từ khóa người dùng nhập không.
    const matchKeyword =
      product.productName.toLowerCase().includes(keyword) ||
      (product.productAuthor &&
        product.productAuthor.toLowerCase().includes(keyword));

    const productTags = Array.isArray(product.productTags)
      ? product.productTags
      : [];
    // Nếu chưa chọn thể loại thì hiện tất cả, còn đã chọn thì kiểm tra tag sản phẩm.
    const matchGenre =
      selectedGenre === "" || productTags.includes(selectedGenre);

    return matchKeyword && matchGenre;
  });

  displayProducts(filteredProducts);
};

if (searchInput) {
  // Mỗi lần gõ chữ vào ô tìm kiếm thì lọc lại danh sách.
  searchInput.addEventListener("input", filterProducts);
}

if (genreFilter) {
  // Khi đổi thể loại trong dropdown thì lọc lại sản phẩm.
  genreFilter.addEventListener("change", filterProducts);
}

renderProducts(); // Gọi API lấy sản phẩm
initHeader(); // Khởi tạo menu di động
renderCartCount(); // Cập nhật số lượng giỏ hàng trên icon
