const photoInput = document.getElementById("photoInput");
const uploadButton = document.getElementById("uploadButton");
const cameraButton = document.getElementById("cameraButton");
const avatarPreview = document.getElementById("avatarPreview");
const avatarPlaceholder = document.getElementById("avatarPlaceholder");
const photoActions = document.getElementById("photoActions");
const photoName = document.getElementById("photoName");
const uploadTitle = document.getElementById("uploadTitle");
const uploadHint = document.getElementById("uploadHint");
const removePhoto = document.getElementById("removePhoto");

function openPhotoPicker() {
  photoInput.click();
}
uploadButton.addEventListener("click", openPhotoPicker);
cameraButton.addEventListener("click", openPhotoPicker);

photoInput.addEventListener("change", () => {
  const file = photoInput.files && photoInput.files[0];
  const error = document.getElementById("photoError");
  error.textContent = "";
  if (!file) return;

  if (!["image/jpeg", "image/png"].includes(file.type)) {
    error.textContent = "لطفاً فقط تصویر JPG یا PNG انتخاب کنید.";
    photoInput.value = "";
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    error.textContent = "حجم تصویر باید کمتر از ۵ مگابایت باشد.";
    photoInput.value = "";
    return;
  }

  const reader = new FileReader();
  reader.onload = event => {
    avatarPreview.src = event.target.result;
    avatarPreview.classList.remove("d-none");
    avatarPlaceholder.classList.add("d-none");
    photoActions.classList.remove("d-none");
    photoName.textContent = file.name;
    uploadTitle.textContent = "تصویر انتخاب شد";
    uploadHint.textContent = "برای تغییر تصویر کلیک کنید";
  };
  reader.readAsDataURL(file);
});

removePhoto.addEventListener("click", () => {
  photoInput.value = "";
  avatarPreview.removeAttribute("src");
  avatarPreview.classList.add("d-none");
  avatarPlaceholder.classList.remove("d-none");
  photoActions.classList.add("d-none");
  uploadTitle.textContent = "برای انتخاب عکس کلیک کنید";
  uploadHint.textContent = "فرمت‌های مجاز: JPG ،PNG";
  document.getElementById("photoError").textContent = "";
});

const digits = value => value.replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))
                              .replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d));

document.getElementById("phone").addEventListener("input", e => {
  e.target.value = e.target.value.replace(/[^\d۰-۹٠-٩+\s-]/g, "");
});
document.getElementById("nationalCode").addEventListener("input", e => {
  e.target.value = e.target.value.replace(/[^\d۰-۹٠-٩]/g, "").slice(0, 10);
});

// فرم صرفاً نمایشی است؛ دکمه ثبت عمداً هیچ عملیات یا ارسال اطلاعاتی انجام نمی‌دهد.
