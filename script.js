//////////// DOM ////////////
const openDebtBtn = document.getElementById("open-debt-modal-btn");
const openPaymentBtn = document.getElementById("open-payment-modal-btn");
const addDebtModal = document.getElementById("add-debt-modal");
const paymentModal = document.getElementById("payment-modal");
const allCloseBtn = document.querySelectorAll(".close-btn");
const addDebtForm = document.getElementById("add-debt-form");
const addDebtorName = document.getElementById("debtor-name");
const addDebtAmount = document.getElementById("debt-amount");
const addDebtorPhone = document.getElementById("debtor-phone");
const addDebtDate = document.getElementById("debt-date");
const addDebtDesc = document.getElementById("debt-desc");
const debtorsList = document.getElementById("debtors-list");
const totalRemaining = document.getElementById("total-remaining");
const paymentForm = document.getElementById("payment-form");
const selectCustomer = document.getElementById("select-customer");
const paymentAmount = document.getElementById("payment-amount");
const paymentDate = document.getElementById("payment-date");
const paymentDesc = document.getElementById("payment-desc");
const searchInput = document.getElementById("search-input");
const modalCustomerSearch = document.getElementById("modal-customer-search");
const exportCsvBtn = document.getElementById("export-csv-btn");
const importCsvBtn = document.getElementById("import-csv-btn");
const csvFileInput = document.getElementById("csv-file-input");

///////// State ////////////

let debtors = loadDebtors() || [];
let editingId = null;



////////Storage Function ///////////

function saveDebtors(){
    localStorage.setItem("debtors-data", JSON.stringify(debtors));
}

function loadDebtors(){
    const loadedDebtors = localStorage.getItem("debtors-data");
    return JSON.parse(loadedDebtors);
}

function exportToExcelCsv() {
  if (debtors.length === 0) {
    alert("دیتایی برای پشتیبان‌گیری وجود ندارد");
    return;
  }

  const headers = [
    "نام مشتری",
    "نوع تراکنش",
    "شماره تماس",
    "کل قرض",
    "مبلغ پرداختی",
    "باقی‌مانده",
    "تاریخ",
    "توضیحات"
  ];

  const rows = [];

  debtors.forEach((debtor) => {
    const totalPaid = getTotalPaid(debtor);
    const remaining = getRemainingBalance(debtor);

    // ۱. سطر اصلی مشتری (خلاصه قرض)
    rows.push([
      `"${debtor.name.replace(/"/g, '""')}"`,
      `"قرض اصلی"`,
      `"${debtor.phone}"`,
      debtor.totalAmount,
      totalPaid,
      remaining,
      `"${debtor.date}"`,
      `"${debtor.desc.replace(/"/g, '""')}"`
    ].join(","));

    // ۲. سطرهای جزئیات هر پرداخت (اگر پرداختی ثبت شده باشد)
    debtor.payments.forEach((payment) => {
      rows.push([
        `"${debtor.name.replace(/"/g, '""')}"`,
        `"↳ پرداخت"`,
        `"${debtor.phone}"`,
        `""`,
        payment.amount,
        `""`,
        `"${payment.date}"`,
        `"${payment.desc.replace(/"/g, '""')}"`
      ].join(","));
    });
  });

  const csvContent = [headers.join(","), ...rows].join("\n");

  const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `debtors-backup-${getTodayAfghanDate().replace(/\//g, "-")}.csv`;
  link.click();

  URL.revokeObjectURL(url);
}

function parseCsvRow(rowText) {
  const cells = [];
  let current = "";
  let insideQuotes = false;

  for (let i = 0; i < rowText.length; i++) {
    const char = rowText[i];

    if (char === '"') {
      insideQuotes = !insideQuotes;
    } else if (char === "," && !insideQuotes) {
      cells.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }

  cells.push(current.trim());
  return cells;
}

async function importFromExcelCsv(file) {
  const rawText = await file.text();
  const cleanText = rawText.replace(/^\uFEFF/, "");

  const lines = cleanText
    .split(/\r?\n/)
    .filter((line) => line.trim() !== "");

  if (lines.length <= 1) {
    alert("فایل انتخاب شده خالی یا نامعتبر است");
    return;
  }

  const dataLines = lines.slice(1);
  const importedDebtors = [];
  let currentDebtor = null;

  dataLines.forEach((line, index) => {
    const cols = parseCsvRow(line);
    const [name, type, phone, totalAmount, paidAmount, remaining, date, desc] = cols;

    if (type === "قرض اصلی") {
      currentDebtor = {
        id: Date.now() + index,
        name: name || "",
        phone: phone || "",
        totalAmount: toEnglishNumber(totalAmount || "0"),
        date: date || "",
        desc: desc || "",
        payments: []
      };
      importedDebtors.push(currentDebtor);
    } else if (type.includes("پرداخت") && currentDebtor !== null) {
      currentDebtor.payments.push({
        amount: toEnglishNumber(paidAmount || "0"),
        date: date || "",
        desc: desc || ""
      });
    }
  });

  if (importedDebtors.length === 0) {
    alert("هیچ مشتری معتبری در فایل یافت نشد");
    return;
  }

  if (confirm("آیا می‌خواهید معلومات قبلی جایگزین فایل جدید شود؟ (Cancel برای اضافه کردن به قبلی‌ها)")) {
    debtors = importedDebtors;
  } else {
    debtors = [...importedDebtors, ...debtors];
  }

  saveDebtors();
  renderDebtors();
  alert("معلومات با موفقیت بازیابی شد!");
}


/////////Render function ////////////

function getRemainingBalance(debtor){
    return debtor.totalAmount - getTotalPaid(debtor);
}

function getTotalPaid(debtor){
    return debtor.payments.reduce((sum, payment)=> sum + payment.amount, 0);
}

function renderDebtors(list = debtors){
    debtorsList.innerHTML = "";
    
    let grandTotalRemaining = debtors.reduce((sum, debtor)=>{
        return sum + getRemainingBalance(debtor);
    }, 0);
    
    if(list.length === 0){
        debtorsList.innerHTML = `<p style="text-align:center; color:#6b7280;">مشتری یافت نشد</p>`;
    }
    
    list.forEach((debtor)=>{
        const totalPaid = getTotalPaid(debtor);
        const remaining = getRemainingBalance(debtor);
        
        
        let historyHTML = "";
        if(debtor.payments.length === 0){
            historyHTML = '<li class="history-item">هنوز پرداختی ثبت نشده است</li>';
        }else{
            historyHTML = debtor.payments.map((payment)=> `
              <li class="history-item">
                <div class="history-info">
                  <span class="history-date">${payment.date}</span>
                  <small class="history-desc">${payment.desc}</small>
                </div>
                <span class="history-amount">+ ${payment.amount}</span>
               </li>
            `).join("");
        }
        
        const cardHTML = `
            <div class="debtor-card">
          
        <div class="card-header">
  <div>
    <h3 class="debtor-name">${debtor.name}</h3>
    <p class="debtor-phone">${debtor.phone}</p>
  </div>
  <div class="card-actions">
    <span class="debtor-date">${debtor.date}</span>
    <div class="icon-buttons">
      <button type="button" class="action-btn edit-btn" data-id="${debtor.id}">ویرایش</button>
      <button type="button" class="action-btn delete-btn" data-id="${debtor.id}">حذف</button>
    </div>
  </div>
</div>


        <p class="debtor-desc">${debtor.desc}</p>

        <div class="amounts-grid">
          <div class="amount-item">
          <small>کل قرض:</small>
          <span>${debtor.totalAmount}</span>
        </div>
          <div class="amount-item">
          <small>پرداخت شده:</small>
          <span class="text-paid">${totalPaid}</span>
        </div>
          <div class="amount-item">
            <small>باقی‌مانده:</small>
            <strong class="text-remaining">${remaining}</strong>
          </div>
        </div>

      <!-- بخش تاریخچه پرداخت‌ها (باز و بسته شونده) -->
      <details class="payment-history">
    <summary class="history-toggle">مشاهده تاریخچه پرداخت‌ها (${debtor.payments.length})</summary>
    <ul class="history-list">
      ${historyHTML}
    </ul>
  </details>
  </div>
        `;
        
        debtorsList.insertAdjacentHTML("beforeend", cardHTML
        );
    })
    
    totalRemaining.textContent =  `${grandTotalRemaining.toLocaleString("fa-AF")} افغانی`;
    
}



function toEnglishNumber(str) {
  const cleanStr = str.replace(/[,.]/g, "");
  const persianDigits = "۰۱۲۳۴۵۶۷۸۹";
  const arabicDigits = "٠١٢٣٤٥٦٧٨٩";
  let result = "";

  for (let i = 0; i < cleanStr.length; i++) {
    const char = cleanStr[i];

    if (persianDigits.includes(char)) {
      result += persianDigits.indexOf(char);
    } else if (arabicDigits.includes(char)) {
      result += arabicDigits.indexOf(char);
    } else {
      result += char;
    }
  }

  return Number(result);
}

function populateCustomerSelect(list = debtors){
     selectCustomer.innerHTML = '<option value="">-- مشتری را انتخاب کنید --</option>';
     
     
     list.forEach((debtor)=>{
         const remaining = getRemainingBalance(debtor);
         const optionEl = `<option value="${debtor.id}">${debtor.name}:- باقی مانده ${remaining}</option>`
         selectCustomer.insertAdjacentHTML("beforeend", optionEl);
     })
     
     if(list.length === 1){
         selectCustomer.value = list[0].id
     }
     

}

function formatAmountInput(inputEl){
    let raw = inputEl.value.trim();
    if(raw === ""){
        inputEl.value = "";
        return;
    }
    
    const numericValue = toEnglishNumber(raw);
    
    if(isNaN(numericValue) || numericValue === 0){
        inputEl.value = "";
        return;
    }

    inputEl.value = numericValue.toLocaleString("en-US")
}

function getTodayAfghanDate(){
    const todayDate = new Intl.DateTimeFormat("fa-AF-u-ca-persian",{
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).format(new Date())
    
    return todayDate;
}



//////// EventListeners ////////////

openDebtBtn.addEventListener("click",  ()=>{
    addDebtModal.classList.remove("hidden");
    
    addDebtDate.value = getTodayAfghanDate();
})

openPaymentBtn.addEventListener("click", ()=>{
    paymentModal.classList.remove("hidden");
    paymentDate.value = getTodayAfghanDate();
    modalCustomerSearch.value = "";
    populateCustomerSelect();
})

allCloseBtn.forEach((btn)=>{
    btn.addEventListener("click", ()=>{
        const closeBtn = document.getElementById(btn.dataset.close);
        closeBtn.classList.add("hidden");
        
    })
})

modalCustomerSearch.addEventListener("input", ()=> {
    const query = modalCustomerSearch.value.trim().toLowerCase();
    const filtered = debtors.filter((debtor)=> debtor.name.toLowerCase().includes(query) || debtor.phone.includes(query));
    populateCustomerSelect(filtered);
})

addDebtForm.addEventListener("submit", (e)=>{
    e.preventDefault();
    
    const amount = toEnglishNumber(addDebtAmount.value.trim());
    if(isNaN(amount) || amount <= 0){
        alert("لطفاً مبلغ درست وارد کنید");
        return;
    }
    
    const customarObj = {
        id: Date.now(),
        name: addDebtorName.value.trim(),
        totalAmount: Number(amount),
        phone: addDebtorPhone.value.trim(),
        date: addDebtDate.value.trim(),
        desc: addDebtDesc.value.trim(),
        payments: []
        
    }
    
    if(editingId !== null){
        const existingDebtor = debtors.find((debtor)=> debtor.id === editingId);
        
        if(existingDebtor){
            if (amount < getTotalPaid(existingDebtor)) {
                alert("مبلغ کل قرض نمی‌تواند کمتر از مبلغ پرداخت شده باشد");
                return;
            }
            
            existingDebtor.name = addDebtorName.value.trim();
            existingDebtor.totalAmount = amount;
            existingDebtor.phone = addDebtorPhone.value.trim();
            existingDebtor.date = addDebtDate.value.trim();
            existingDebtor.desc = addDebtDesc.value.trim();
        }
        editingId = null
    }else{
         debtors.unshift(customarObj);
         
    }
    
    saveDebtors();
    renderDebtors();
    addDebtForm.reset();
    addDebtModal.classList.add("hidden");
    
   
    
})

addDebtAmount.addEventListener("input", ()=> formatAmountInput(addDebtAmount));

paymentForm.addEventListener("submit", (e)=>{
    e.preventDefault();
    
    const selectId = Number(selectCustomer.value);
    const amount = Number(toEnglishNumber(paymentAmount.value.trim()));
    
    if(!selectId || amount <= 0 || isNaN(amount)){
        alert("لطفاً مشتری را انتخاب کنید و مبلغ معتبر وارد نمایید");
        return
    }
    
    const targertDebtor = debtors.find((debtor)=> debtor.id === selectId);
    
    if(amount > getRemainingBalance(targertDebtor)){
        alert ("مبلغ پرداختی بیشتر از باقی‌مانده قرض است") ;
        return;
    }
    
    if(targertDebtor){
        targertDebtor.payments.unshift({
            amount: amount,
            date: paymentDate.value.trim(),
            desc: paymentDesc.value.trim()
        })
    }
    
    saveDebtors();
    renderDebtors();
    paymentForm.reset();
    paymentModal.classList.add("hidden");
    
})

paymentAmount.addEventListener("input", ()=> formatAmountInput(paymentAmount));

searchInput.addEventListener("input", ()=>{
    const query = searchInput.value.trim().toLowerCase();
    
    const filterDebtors = debtors.filter((debtor)=>{
        if(debtor.name.trim().toLowerCase().includes(query) || debtor.phone.includes(query)){
            return true;
        }
    })
    
    renderDebtors(filterDebtors);
})

debtorsList.addEventListener("click", (e)=>{
    const deleteBtn = e.target.closest(".delete-btn");
    if(deleteBtn){
        const id = Number(deleteBtn.dataset.id);
    
        if (!confirm("آیا مطمئن هستید که می‌خواهید این مشتری را حذف کنید؟")){
           return;
        }
        debtors = debtors.filter((debtor)=> debtor.id !== id);
        saveDebtors();
        renderDebtors();
    }
    
    const editBtn = e.target.closest(".edit-btn");
    
    if(editBtn){
        const id = Number(editBtn.dataset.id);
        
        const debtorToEdit = debtors.find((debtor)=> debtor.id === id);
        editingId = id;
        
        addDebtorName.value = debtorToEdit.name;
        addDebtAmount.value = debtorToEdit.totalAmount.toLocaleString("en-US");
        addDebtDesc.value = debtorToEdit.desc;
        addDebtDate.value = debtorToEdit.date;
        addDebtorPhone.value = debtorToEdit.phone;
        
        addDebtModal.classList.remove("hidden");
        
    }
})

exportCsvBtn.addEventListener("click", exportToExcelCsv);

importCsvBtn.addEventListener("click", ()=> csvFileInput.click());

csvFileInput.addEventListener("click", (e)=>{
    const file = e.target.files[0];
    if(file){
        importFromExcelCsv(file);
        csvFileInput.value = "";
    }
})



renderDebtors();








































