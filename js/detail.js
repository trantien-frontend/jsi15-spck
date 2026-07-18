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
  getDoc,
} from "./config.js";

import { CLOUD_URL, ROLE_ACCOUNT, STORAGE_KEY } from "./const.js";
import { handleShowToast, renderCartCount, initHeader } from "./common.js";

const params = new URLSearchParams(window.location.search);
// Lấy id sản phẩm trên URL, ví dụ detail.html?id=abc123.
const id = params.get("id");

// Hàm này dùng khi không tìm thấy sản phẩm hoặc tải dữ liệu bị lỗi.
const showDetailMessage = (message) => {
  const divImgWrap = document.querySelector(".detail-img-wrap");
  const divVolumeThumbs = document.querySelector(".volume-thumbs");
  const divDetailDesc = document.querySelector(".detail-desc");
  const divDetailSidebar = document.querySelector(".detail-info-sidebar");
  const divDetailsynopsis = document.querySelector(".detail-synopsis");

  if (divImgWrap) divImgWrap.innerHTML = "";
  if (divVolumeThumbs) divVolumeThumbs.innerHTML = "";
  if (divDetailSidebar) divDetailSidebar.innerHTML = "";
  if (divDetailsynopsis) divDetailsynopsis.innerHTML = "";
  if (divDetailDesc) {
    divDetailDesc.innerHTML = `
      <p class="mb-3">${message}</p>
      <a href="products.html" class="btn btn-warning fw-semibold">Quay lại danh sách</a>
    `;
  }
};

// Hàm này thêm sản phẩm đang xem vào giỏ hàng trong localStorage.
const handleAddCart = (product, quantity) => {
  // Đọc giỏ hàng cũ; nếu chưa có thì tạo mảng rỗng.
  const cart = JSON.parse(localStorage.getItem("cart")) || [];

  const cartItem = {
    id: product.id,
    quantity: quantity,
  };

  // Tìm xem sản phẩm này đã có trong giỏ hàng chưa.
  const existProduct = cart.find((item) => item.id === product.id);

  if (existProduct) {
    // Nếu cộng thêm mà vượt quá tồn kho thì dừng lại.
    if (existProduct.quantity + quantity > product.productQuantity) {
      handleShowToast("Error", "Số lượng vượt quá tồn kho!", new Date());
      return;
    }

    // Nếu không vượt quá tồn kho thì cộng dồn số lượng vào sản phẩm cũ.
    existProduct.quantity += quantity;
    handleShowToast("Message", "Đã cập nhật số lượng giỏ hàng", new Date());
  } else {
    // Nếu sản phẩm chưa có trong giỏ thì thêm mới vào mảng cart.
    cart.push(cartItem);
    handleShowToast(
      "Success",
      "Thêm sản phẩm vào giỏ hàng thành công!",
      new Date(),
    );
  }

  // Lưu giỏ hàng lại dưới dạng chuỗi JSON vì localStorage chỉ lưu được string.
  localStorage.setItem("cart", JSON.stringify(cart));

  // Cập nhật số lượng trên icon giỏ hàng ở header.
  renderCartCount();
};

// Hàm này lấy chi tiết sản phẩm từ Firestore rồi vẽ lên trang detail.
const renderDetailProduct = async () => {
  if (!id) {
    // Nếu không có id trên URL thì không biết phải lấy sản phẩm nào.
    showDetailMessage("Không tìm thấy sản phẩm.");
    return;
  }

  let snapshot;
  try {
    // doc(db, "products", id) trỏ tới đúng document sản phẩm theo id.
    const productRef = doc(db, "products", id);
    // getDoc() lấy dữ liệu của một document cụ thể.
    snapshot = await getDoc(productRef);
  } catch (error) {
    console.error("Lỗi tải sản phẩm:", error);
    showDetailMessage("Không tải được thông tin sản phẩm.");
    return;
  }

  if (!snapshot.exists()) {
    // exists() kiểm tra document đó có thật trong Firebase không.
    showDetailMessage("Sản phẩm không tồn tại.");
    return;
  }

  // Gộp id của document với dữ liệu sản phẩm để dùng khi render.
  const product = { id: snapshot.id, ...snapshot.data() };
  const {
    imageURL,
    productAuthor,
    productName,
    productPrice,
    productQuantity,
    productStatus,
    productTags,
    productsDesc,
    nxbProduct,
  } = product;
  const tags = Array.isArray(productTags) ? productTags : [];
  // Đổi số lượng về kiểu number để so sánh khi tăng/giảm giỏ hàng.
  const stock = Number(productQuantity) || 0;

  const navTag = document.querySelector("#tag");
  const sepTag = document.querySelector("#sep-tag");
  const current = document.querySelector("#current");

  current.textContent = product.productName;

  // Nếu sản phẩm có tag thể loại thì hiện tag đầu tiên trên breadcrumb.
  if (tags.length > 0) {
    navTag.textContent = tags[0];
    navTag.classList.remove("d-none");
    sepTag.classList.remove("d-none");
  } else {
    navTag.classList.add("d-none");
    sepTag.classList.add("d-none");
  }

  const divImgWrap = document.querySelector(".detail-img-wrap");
  const divVolumeThumbs = document.querySelector(".volume-thumbs");
  // Render ảnh bìa sản phẩm; nếu thiếu ảnh thì dùng ảnh mặc định.
  divImgWrap.innerHTML = `
    <img
      src="${imageURL || "./imgs/main-picture.png"}"
      alt="${productName}"
      class="detail-cover"
    />
    <div class="detail-badges">
      <span class="badge-status authentic">Chính hãng NXB Kim Đồng</span>
    </div>
  `;

  divVolumeThumbs.innerHTML = ``; // Bỏ qua ảnh phụ ảo

  const divDetailDesc = document.querySelector(".detail-desc");
  // Render tên truyện, tác giả, giá, tình trạng kho và nút thao tác.
  divDetailDesc.innerHTML = `
    <h1>${productName}</h1>
    <p class="alt-title">Tác giả: ${productAuthor}</p>

    <!-- Trạng thái kho -->
    <div class="detail-rating-row">
      <span class="sold-count">
        Tình trạng: <strong>${stock > 0 ? "Còn hàng" : "Hết hàng"}</strong>
      </span>
    </div>

    <!-- Giá bán -->
    <div class="detail-price-box">
      <span class="detail-price">${Number(productPrice).toLocaleString("vi-VN")} ₫</span>
    </div>

    <!-- Chọn số lượng mua -->
    <div class="detail-options">
      <div class="option-group">
        <label class="option-label">Số lượng:</label>
        <div class="qty-group">
          <button class="qty-btn" id="qty-minus">
            <i class="fa-solid fa-minus"></i>
          </button>
          <input
            type="number"
            class="qty-input"
            id="qty-input"
            value="1"
            min="1"
            max="${stock}"
          />
          <button class="qty-btn" id="qty-plus">
            <i class="fa-solid fa-plus"></i>
          </button>
          <span class="qty-stock">Còn ${stock} sản phẩm trong kho</span>
        </div>
      </div>
    </div>

    <!-- Các nút thao tác -->
    <div class="detail-actions">
      <button class="btn-action-primary btn-buy" id="btn-buy">
        <i class="fa-solid fa-bolt"></i> Mua ngay
      </button>
      <button class="btn-action-secondary btn-cart" id="btn-cart">
        <i class="fa-solid fa-cart-plus"></i> Thêm vào giỏ hàng
      </button>
    </div>
  `;

  const qtyInput = document.querySelector("#qty-input");
  const qtyMinusBtn = document.querySelector("#qty-minus");
  const qtyPlusBtn = document.querySelector("#qty-plus");
  const btnBuy = document.querySelector(".btn-buy");
  const btnCart = document.querySelector(".btn-cart");

  // Nút cộng chỉ tăng khi số lượng chưa vượt quá tồn kho.
  qtyPlusBtn.addEventListener("click", () => {
    if (Number(qtyInput.value) >= stock) {
      return; // Không cho tăng quá số lượng tồn kho
    }
    qtyInput.value = Number(qtyInput.value) + 1;
  });

  // Nút trừ chỉ giảm tới 1, không cho xuống 0.
  qtyMinusBtn.addEventListener("click", () => {
    if (Number(qtyInput.value) <= 1) {
      return; // Không cho giảm xuống dưới 1
    }
    qtyInput.value = Number(qtyInput.value) - 1;
  });

  // Khi bấm thêm vào giỏ, lấy số lượng trong input rồi gọi handleAddCart().
  btnCart.addEventListener("click", () => {
    handleAddCart(product, Number(qtyInput.value));
  });

  // Nếu hết hàng thì khóa input và các nút mua để không thêm vào giỏ được.
  if (stock > 0) {
    qtyInput.value = 1;
    qtyInput.min = 1;
    qtyInput.max = stock;
  } else {
    qtyInput.value = 0;
    qtyMinusBtn.disabled = true;
    qtyPlusBtn.disabled = true;
    btnBuy.disabled = true;
    btnCart.disabled = true;
    qtyInput.disabled = true;
  }

  const divDetailSidebar = document.querySelector(".detail-info-sidebar");
  // Render bảng thông tin phụ như thể loại, tác giả, nhà xuất bản.
  divDetailSidebar.innerHTML = `
    <div class="info-card">
      <h4 class="info-card-title">
        <i class="fa-solid fa-circle-info"></i> Thông tin chi tiết
      </h4>
      <table class="detail-table">
        <tbody>
          <tr>
            <td class="label">Thể loại</td>
            <td>
              ${tags.map((tag) => `<span class="genre-pill">${tag}</span>`).join(", ") || "Đang cập nhật"}
            </td>
          </tr>
          <tr>
            <td class="label">Tác giả</td>
            <td>${productAuthor}</td>
          </tr>
          <tr>
            <td class="label">Nhà xuất bản</td>
            <td>${nxbProduct || "Đang cập nhật"}</td>
          </tr>
        </tbody>
      </table>
    </div>
  `;

  const divDetailsynopsis = document.querySelector(".detail-synopsis");
  // Render mô tả sản phẩm ở cuối trang.
  divDetailsynopsis.innerHTML = `
    <h4><i class="fa-solid fa-file-lines"></i> Mô tả sản phẩm</h4>
    <p>${productsDesc || "Chưa có mô tả chi tiết cho sản phẩm này."}</p>
  `;
};

renderDetailProduct(); // Lấy chi tiết sản phẩm và vẽ giao diện
initHeader(); // Khởi tạo menu di động
renderCartCount(); // Hiển thị số lượng giỏ hàng hiện tại
