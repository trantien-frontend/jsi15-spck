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
import { handleShowToast } from "./common.js";

let editingID = null;

const previewImage = document.querySelector("#preview-image");


const currentAdmin = JSON.parse(localStorage.getItem(STORAGE_KEY.account));

// Trang admin yêu cầu đăng nhập, nếu chưa đăng nhập hoặc hết phiên thì về login.
if (!currentAdmin || currentAdmin.session < Date.now()) {
  localStorage.removeItem(STORAGE_KEY.account);
  window.location.href = "./login-form.html";
}

// Nếu tài khoản không phải admin thì không cho vào trang quản trị.
if (currentAdmin && currentAdmin.role !== ROLE_ACCOUNT.admin) {
  window.location.href = "./index.html";
}

const productForm = document.querySelector("#product-form");
const saveProduct = document.querySelector(".btn-modal-save");
const modalTitle = document.querySelector("#modal-title");
const productModal = document.querySelector("#productModal");

// Hàm upload ảnh bìa lên Cloudinary và trả về link ảnh.
const handleUploadImageProduct = async (imageFile) => {
  // Nếu chưa chọn file ảnh thì trả về chuỗi rỗng.
  if (!imageFile || !imageFile.name) {
    return " ";
  }

  const formData = new FormData();
  // FormData dùng để gửi file ảnh lên Cloudinary bằng fetch.
  formData.append("file", imageFile);
  formData.append("upload_preset", "jsi15_preset"); // Preset cấu hình trên Cloudinary

  // Gửi request POST tới Cloudinary.
  const response = await fetch(CLOUD_URL, {
    method: "POST",
    body: formData,
  });

  const data = await response.json();

  // Nếu upload thất bại thì không lưu link ảnh.
  if (!response.ok) {
    console.log("upload failed", data);
    return " ";
  }

  // secure_url là link ảnh sau khi upload thành công.
  return data.secure_url;
};

// Hàm này xử lý cả thêm mới và cập nhật sản phẩm.
const handleAddProduct = async (e) => {
  // Chặn form reload trang.
  e.preventDefault();


  // Lấy toàn bộ dữ liệu người dùng nhập trong form sản phẩm.
  const formDataProduct = new FormData(productForm);
  const nameProduct = formDataProduct.get("product-name");
  const idProduct = formDataProduct.get("product-id");
  const productAuthor = formDataProduct.get("product-tacgia");
  const nxbProduct = formDataProduct.get("product-nxb");
  const priceProduct = formDataProduct.get("product-price");
  const productSL = formDataProduct.get("product-quantity");
  const typeProduct = formDataProduct.get("product-type");
  const tagsProduct = formDataProduct.getAll("product-tags");
  const statusProduct = formDataProduct.get("product-status");
  const imgProduct = formDataProduct.get("product-img");
  const productDesc = formDataProduct.get("product-desc");

  // Các phần kiểm tra dưới đây giúp tránh lưu sản phẩm thiếu thông tin chính.
  if (!nameProduct.trim()) {
    handleShowToast("Error", "Tên sản phẩm không được để trống!", new Date());
    return;
  }
  if (!priceProduct.trim()) {
    handleShowToast("Error", "Giá sản phẩm không được để trống!", new Date());
    return;
  }
  if (!productAuthor.trim()) {
    handleShowToast("Error", "Tên tác giả không được để trống!", new Date());
    return;
  }
  if (!nxbProduct.trim()) {
    handleShowToast(
      "Error",
      "Tên nhà xuất bản không được để trống!",
      new Date(),
    );
    return;
  }

  // Kiểm tra SKU có bị trùng với sản phẩm khác không.
  const isExistID = products.some((product) => {
    return product.productID === idProduct.trim() && product.id !== editingID;
  });

  if (isExistID) {
    handleShowToast(
      "Error",
      "Mã sản phẩm (SKU) đã tồn tại trong hệ thống!",
      new Date(),
    );
    return;
  }

  if (editingID) {
    // Có editingID nghĩa là đang ở chế độ sửa sản phẩm.
    const productRef = doc(db, "products", editingID);
    let imageURL = previewImage.src; // Mặc định giữ lại ảnh cũ

    // Nếu chọn ảnh mới thì upload ảnh mới, còn không thì giữ ảnh cũ.
    if (imgProduct.size > 0) {
      imageURL = await handleUploadImageProduct(imgProduct);
    }

    // updateDoc cập nhật document sản phẩm hiện tại trên Firestore.
    await updateDoc(productRef, {
      productName: nameProduct,
      productID: idProduct,
      productAuthor: productAuthor,
      nxbProduct,
      productPrice: Number(priceProduct),
      productQuantity: Number(productSL),
      productType: typeProduct,
      productTags: tagsProduct,
      productStatus: statusProduct,
      imageURL: imageURL,
      productsDesc: productDesc,
      updatedAt: new Date(),
    });

    handleShowToast("Success", "Cập nhật sản phẩm thành công!", new Date());
    renderProduct(); // Load lại danh sách bảng
    bootstrap.Modal.getInstance(productModal).hide(); // Ẩn modal form
    return;
  }

  // Khi thêm mới thì upload ảnh trước, sau đó lưu sản phẩm vào Firestore.
  const imageURL = await handleUploadImageProduct(imgProduct);

  // addDoc tạo document sản phẩm mới trong collection products.
  await addDoc(collection(db, "products"), {
    productName: nameProduct,
    productID: idProduct,
    productAuthor: productAuthor,
    nxbProduct,
    productPrice: Number(priceProduct),
    productQuantity: Number(productSL),
    productType: typeProduct,
    productTags: tagsProduct,
    productStatus: statusProduct,
    imageURL: imageURL,
    productsDesc: productDesc,
    createdAt: new Date(),
  });

  handleShowToast("Success", "Thêm sản phẩm thành công", new Date());
  renderProduct(); // Tải lại bảng
  bootstrap.Modal.getInstance(productModal).hide(); // Đóng modal
};

let products = []; // Mảng chứa danh sách sản phẩm lấy về từ database

// Hàm này lấy sản phẩm từ Firestore và vẽ các dòng trong bảng admin.
const renderProduct = async () => {
  // Lấy sản phẩm mới nhất lên đầu bảng.
  const productsRef = collection(db, "products");
  const q = query(productsRef, orderBy("createdAt", "desc"));
  const snapshot = await getDocs(q);

  // Lưu danh sách sản phẩm vào biến products để dùng khi sửa/xóa.
  products = snapshot.docs.map((doc) => {
    return {
      id: doc.id,
      ...doc.data(),
    };
  });

  const divParent = document.querySelector("#product-list");

  // Mỗi sản phẩm tương ứng với một dòng <tr> trong bảng.
  const htmls = products.map((product) => {
    const {
      id,
      productName,
      productID,
      productAuthor,
      productPrice,
      productQuantity,
      productType,
      productTags,
      productStatus,
      imageURL,
    } = product;

    return `
    <tr>
      <td><input type="checkbox" /></td>
      <td><span class="id-badge">${productID}</span></td>
      <td><div class="product-thumb"><img src="${imageURL}" alt="" /></div></td>
      <td><div class="product-name"><strong>${productName}</strong><small>${productType}</small></div></td>
      <td>${productAuthor}</td>
      <td>${productTags.map((tag) => `<span class="genre-pill">${tag}</span>`).join("")}</td>
      <td class="amount">${Number(productPrice).toLocaleString("vi-VN")} ₫</td>
      <td>${productQuantity}</td>
      <td><span class="status-pill completed">${productStatus}</span></td>
      <td>
        <div class="action-btns">
          <a href="detail.html?id=${product.id}" class="action-btn view" title="Xem trang SP"><i class="fa-solid fa-eye"></i></a>
          <button btn-edit-id="${product.id}" class="action-btn edit" title="Chỉnh sửa" data-bs-toggle="modal" data-bs-target="#productModal"><i class="fa-solid fa-pen"></i></button>
          <button btn-del-id="${product.id}" class="action-btn delete" title="Xóa"><i class="fa-solid fa-trash"></i></button>
        </div>
      </td>
    </tr>
    `;
  });

  divParent.innerHTML = htmls.join("");

  productDashboard(products); // Cập nhật thống kê trên Dashboard
  await handleDeleteProduct(); // Gắn sự kiện Xóa
  await handleEditProduct(); // Gắn sự kiện Sửa
};

// Hàm này tính các số liệu tổng quan ở dashboard admin.
const productDashboard = (products) => {
  const totalProducts = document.querySelector("#total-products");
  const stockProducts = document.querySelector("#stock-products");
  const outOfStockProducts = document.querySelector("#out-of-stock-products");

  const dashTotal = document.querySelector("#dash-total-products");
  const dashStock = document.querySelector("#dash-stock-products");
  const dashOutOfStock = document.querySelector("#dash-out-of-stock-products");

  // Tổng số sản phẩm trong database.
  const totalCount = products.length;
  // Đếm sản phẩm còn hàng.
  const activeProducts = products.filter(
    (product) => product.productStatus === "Còn hàng",
  ).length;
  // Đếm sản phẩm hết hàng.
  const inactiveProducts = products.filter(
    (product) => product.productStatus === "Hết hàng",
  ).length;

  if (totalProducts) totalProducts.textContent = totalCount;
  if (stockProducts) stockProducts.textContent = activeProducts;
  if (outOfStockProducts) outOfStockProducts.textContent = inactiveProducts;

  if (dashTotal) dashTotal.textContent = totalCount;
  if (dashStock) dashStock.textContent = activeProducts;
  if (dashOutOfStock) dashOutOfStock.textContent = inactiveProducts;
};

// Hàm này gắn sự kiện xóa cho các nút delete trong bảng.
const handleDeleteProduct = async () => {
  const listBtnDel = document.querySelectorAll("[btn-del-id]");
  listBtnDel.forEach((btnDel) => {
    btnDel.addEventListener("click", async () => {
      const id = btnDel.getAttribute("btn-del-id");
      const isConfirm = confirm(
        "Bạn có chắc muốn xóa sản phẩm này khỏi hệ thống?",
      );

      if (!isConfirm) return;

      // deleteDoc xóa document sản phẩm khỏi Firestore theo id.
      await deleteDoc(doc(db, "products", id));
      handleShowToast("Success", "Đã xóa sản phẩm thành công!", new Date());
      renderProduct(); // Load lại bảng sau khi xóa
    });
  });
};

// Đưa form về chế độ thêm mới.
const setAddMode = () => {
  editingID = null;
  modalTitle.innerHTML = `<i class="fa-solid fa-book-medical"></i> Thêm sản phẩm mới`;
  productForm.reset();
  previewImage.src = "";
};

// Đưa form về chế độ chỉnh sửa.
const setEditMode = () => {
  modalTitle.innerHTML = `<i class="fa-solid fa-book-medical"></i> Chỉnh sửa sản phẩm`;
};

const addProductBtn = document.querySelector("#btn-add");
if (addProductBtn) {
  // Bấm nút thêm mới thì reset form để nhập sản phẩm mới.
  addProductBtn.addEventListener("click", setAddMode);
}

// Hàm này gắn sự kiện sửa và đổ dữ liệu sản phẩm vào modal form.
const handleEditProduct = async () => {
  const listBtnEdit = document.querySelectorAll("[btn-edit-id]");
  listBtnEdit.forEach((btnEdit) => {
    btnEdit.addEventListener("click", async () => {
      const id = btnEdit.getAttribute("btn-edit-id");
      // Tìm sản phẩm trong mảng products dựa vào id của nút đang bấm.
      const product = products.find((product) => product.id === id);
      editingID = product.id; // Gắn ID đang edit
      previewImage.src = product.imageURL; // Xem trước ảnh bìa cũ

      setEditMode();

      // Gán dữ liệu cũ vào form để admin chỉnh sửa.
      productForm.elements["product-name"].value = product.productName;
      productForm.elements["product-id"].value = product.productID;
      productForm.elements["product-tacgia"].value = product.productAuthor;
      productForm.elements["product-nxb"].value = product.nxbProduct;
      productForm.elements["product-price"].value = product.productPrice;
      productForm.elements["product-quantity"].value = product.productQuantity;
      productForm.elements["product-type"].value = product.productType;
      productForm.elements["product-status"].value = product.productStatus;
      productForm.elements["product-desc"].value = product.productsDesc;

      // Tick lại các checkbox thể loại mà sản phẩm đang có.
      const tagCheckboxes = productForm.querySelectorAll(
        "[name='product-tags']",
      );
      tagCheckboxes.forEach((cb) => {
        cb.checked = product.productTags.includes(cb.value);
      });
    });
  });
};

renderProduct(); // Vẽ bảng sản phẩm và dashboard
saveProduct.addEventListener("click", handleAddProduct); // Sự kiện nút Save modal form
productModal.addEventListener("hidden.bs.modal", () => {
  setAddMode(); // Trả form về mặc định khi đóng modal
});
