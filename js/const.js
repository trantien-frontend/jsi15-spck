// Regex kiem tra email co dung dang abc@example.com hay khong.
export const REGEX_EMAIL = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

// Regex yeu cau mat khau co chu thuong, chu hoa, so, ky tu dac biet va it nhat 8 ky tu.
export const REGEX_PASSWORD =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

// Role dung de phan quyen: user thuong va admin quan tri.
export const ROLE_ACCOUNT = {
  user: "user",
  admin: "admin",
};

// Ten key dung khi luu tai khoan dang nhap vao localStorage.
export const STORAGE_KEY = {
  account: "USER_LOGGED",
};

// API Cloudinary dung de upload anh bia san pham trong trang admin.
export const CLOUD_URL =
  "https://api.cloudinary.com/v1_1/dr1hxnpes/image/upload";
