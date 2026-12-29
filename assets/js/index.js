// ^ Write your JavaScript code here

document.addEventListener("DOMContentLoaded", function () {
  "use strict";

  // =========================================
  // 1. GET HTML ELEMENTS
  // =========================================

  var rowData = document.getElementById("rowData");
  var searchInput = document.getElementById("searchInput");
  var contactForm = document.getElementById("contactForm");

  var addContactBtn = document.getElementById("addContactBtn");
  var saveContactBtn = document.getElementById("saveContactBtn");
  var updateContactBtn = document.getElementById("updateContactBtn");

  var modalElement = document.getElementById("addContactModal");
  var modalTitle = document.getElementById("addContactModalLabel");

  var favoritesList = document.getElementById("favoritesList");
  var emergencyList = document.getElementById("emergencyList");

  var totalContacts = document.getElementById("totalContacts");
  var favoritesCount = document.getElementById("favoritesCount");
  var emergencyCount = document.getElementById("emergencyCount");
  var contactsCount = document.getElementById("contactsCount");

  var fullNameInput = document.getElementById("fullName");
  var phoneNumberInput = document.getElementById("phoneNumber");
  var emailAddressInput = document.getElementById("emailAddress");
  var addressInput = document.getElementById("address");
  var groupInput = document.getElementById("group");
  var notesInput = document.getElementById("notes");

  var isFavoriteInput = document.getElementById("isFavorite");
  var isEmergencyInput = document.getElementById("isEmergency");

  var photoInput = document.getElementById("photoInput");
  var photoPreview = document.querySelector(".contact-photo-preview");

  if (!rowData || !contactForm) {
    console.error("ContactHub: Required HTML elements were not found.");
    return;
  }

  // Bootstrap modal
  var contactModal = null;

  if (window.bootstrap && modalElement) {
    contactModal = bootstrap.Modal.getOrCreateInstance(modalElement);
  }

  // =========================================
  // 2. APPLICATION VARIABLES
  // =========================================

  var storageKey = "contactHubContacts";
  var contacts = [];
  var editingId = null;
  var selectedPhoto = "";

  // =========================================
  // 3. HELPER FUNCTIONS
  // =========================================

  function generateId() {
    return "contact-" + Date.now() + "-" +
      Math.floor(Math.random() * 100000);
  }

  function escapeHTML(value) {
    return String(value || "").replace(/[&<>"']/g, function (char) {
      var entities = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      };

      return entities[char];
    });
  }

  function getInitials(name) {
    var words = String(name || "").trim().split(/\s+/);

    if (words.length === 1) {
      return words[0].substring(0, 2).toUpperCase();
    }

    return (
      words[0].charAt(0) +
      words[words.length - 1].charAt(0)
    ).toUpperCase();
  }

  function getGroupName(group) {
    var groups = {
      family: "Family",
      friends: "Friends",
      work: "Work",
      school: "School",
      other: "Other"
    };

    return groups[group] || "Other";
  }

  function showMessage(message, type) {
    if (window.Swal) {
      Swal.fire({
        text: message,
        icon: type || "success",
        confirmButtonText: "OK"
      });
    } else {
      alert(message);
    }
  }

  function saveContacts() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(contacts));
      return true;
    } catch (error) {
      console.error("Storage error:", error);
      showMessage(
        "Could not save the contacts. Try using a smaller photo.",
        "error"
      );
      return false;
    }
  }

  // =========================================
  // 4. READ THE CONTACTS ALREADY IN HTML
  // =========================================

  function getInitialContacts() {
    var initialContacts = [];

    var cards = rowData.querySelectorAll(".contact-card");

    cards.forEach(function (card) {
      var nameElement = card.querySelector(".contact-info h4");
      var phoneElement = card.querySelector(".contact-detail.phone span");
      var emailElement = card.querySelector(".contact-detail.email span");
      var addressElement = card.querySelector(".contact-detail.address span");

      if (!nameElement || !phoneElement) {
        return;
      }

      var groupElement = card.querySelector(".contact-tags .tag:not(.emergency)");
      var favoriteButton = card.querySelector(".contact-action.favorite");
      var emergencyButton = card.querySelector(".contact-action.emergency");
      var avatar = card.querySelector(".contact-avatar");
      var avatarImage = avatar ? avatar.querySelector("img") : null;

      var group = "other";

      if (groupElement) {
        ["family", "friends", "work", "school", "other"].forEach(function (item) {
          if (groupElement.classList.contains(item)) {
            group = item;
          }
        });
      }

      initialContacts.push({
        id: generateId(),
        name: nameElement.textContent.trim(),
        phone: phoneElement.textContent.trim(),
        email: emailElement ? emailElement.textContent.trim() : "",
        address: addressElement ? addressElement.textContent.trim() : "",
        group: group,
        notes: "",
        favorite: favoriteButton
          ? favoriteButton.classList.contains("active")
          : false,
        emergency: emergencyButton
          ? emergencyButton.classList.contains("active")
          : false,
        photo: avatarImage ? avatarImage.src : ""
      });
    });

    return initialContacts;
  }

  // =========================================
  // 5. LOAD AND SAVE DATA
  // =========================================

  function loadContacts() {
    var savedData = null;

    try {
      savedData = localStorage.getItem(storageKey);
    } catch (error) {
      console.warn("Local storage is unavailable.");
    }

    if (savedData) {
      try {
        var parsedData = JSON.parse(savedData);

        contacts = Array.isArray(parsedData)
          ? parsedData
          : getInitialContacts();

      } catch (error) {
        contacts = getInitialContacts();
      }
    } else {
      contacts = getInitialContacts();
      saveContacts();
    }

    renderContacts();
  }

  // =========================================
  // 6. CONTACT AVATAR
  // =========================================

  function getAvatarHTML(contact) {
    if (contact.photo) {
      return '<img src="' + escapeHTML(contact.photo) +
        '" alt="' + escapeHTML(contact.name) +
        '" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">';
    }

    return escapeHTML(getInitials(contact.name));
  }

  // =========================================
  // 7. DISPLAY CONTACTS
  // =========================================

  function renderContacts() {
    var searchValue = searchInput
      ? searchInput.value.toLowerCase().trim()
      : "";

    var filteredContacts = contacts.filter(function (contact) {
      return (
        String(contact.name || "").toLowerCase().includes(searchValue) ||
        String(contact.phone || "").toLowerCase().includes(searchValue) ||
        String(contact.email || "").toLowerCase().includes(searchValue)
      );
    });

    if (filteredContacts.length === 0) {
      rowData.innerHTML =
        '<div class="col-12">' +
          '<p class="text-center text-muted py-4">No contacts found.</p>' +
        '</div>';

      renderSidebars();
      updateCounters();
      return;
    }

    var html = "";

    filteredContacts.forEach(function (contact) {
      var name = escapeHTML(contact.name);
      var phone = escapeHTML(contact.phone);
      var email = escapeHTML(contact.email);
      var address = escapeHTML(contact.address);

      var group = ["family", "friends", "work", "school", "other"]
        .includes(contact.group) ? contact.group : "other";

      var favoriteClass = contact.favorite ? " active" : "";
      var emergencyClass = contact.emergency ? " active" : "";

      var emailHTML = contact.email
        ? '<div class="contact-detail email">' +
            '<i class="fas fa-envelope"></i>' +
            '<span>' + email + '</span>' +
          '</div>'
        : "";

      var addressHTML = contact.address
        ? '<div class="contact-detail address">' +
            '<i class="fas fa-map-marker-alt"></i>' +
            '<span>' + address + '</span>' +
          '</div>'
        : "";

      var emergencyTag = contact.emergency
        ? '<span class="tag emergency">' +
            '<i class="fas fa-heartbeat"></i> Emergency' +
          '</span>'
        : "";

      html +=
        '<div class="col-md-6">' +
          '<div class="contact-card" data-id="' +
            escapeHTML(contact.id) + '">' +

            '<div class="contact-header">' +
              '<div class="contact-avatar bg-primary">' +
                getAvatarHTML(contact) +
              '</div>' +

              '<div class="contact-info">' +
                '<h4>' + name + '</h4>' +
              '</div>' +
            '</div>' +

            '<div class="contact-details">' +
              '<div class="contact-detail phone">' +
                '<i class="fas fa-phone"></i>' +
                '<span>' + phone + '</span>' +
              '</div>' +
              emailHTML +
              addressHTML +
            '</div>' +

            '<div class="contact-tags">' +
              '<span class="tag ' + group + '">' +
                escapeHTML(getGroupName(group)) +
              '</span>' +
              emergencyTag +
            '</div>' +

            '<div class="contact-actions">' +

              '<button type="button" class="contact-action call" ' +
                'title="Call" data-action="call">' +
                '<i class="fas fa-phone"></i>' +
              '</button>' +

              '<button type="button" class="contact-action email" ' +
                'title="Email" data-action="email">' +
                '<i class="fas fa-envelope"></i>' +
              '</button>' +

              '<button type="button" class="contact-action favorite' +
                favoriteClass + '" title="Favorite" data-action="favorite">' +
                '<i class="' +
                  (contact.favorite ? "fas" : "far") +
                  ' fa-star"></i>' +
              '</button>' +

              '<button type="button" class="contact-action emergency' +
                emergencyClass + '" title="Emergency" data-action="emergency">' +
                '<i class="' +
                  (contact.emergency ? "fas" : "far") +
                  ' fa-heart"></i>' +
              '</button>' +

              '<button type="button" class="contact-action" ' +
                'title="Edit" data-action="edit">' +
                '<i class="fas fa-edit"></i>' +
              '</button>' +

              '<button type="button" class="contact-action delete" ' +
                'title="Delete" data-action="delete">' +
                '<i class="fas fa-trash"></i>' +
              '</button>' +

            '</div>' +
          '</div>' +
        '</div>';
    });

    rowData.innerHTML = html;

    renderSidebars();
    updateCounters();
  }

  // =========================================
  // 8. FAVORITES AND EMERGENCY LISTS
  // =========================================

  function renderSidebars() {
    var favoriteContacts = contacts.filter(function (contact) {
      return contact.favorite;
    });

    var emergencyContacts = contacts.filter(function (contact) {
      return contact.emergency;
    });

    favoritesList.innerHTML = favoriteContacts.length
      ? favoriteContacts.map(function (contact) {
          return createSidebarCard(contact);
        }).join("")
      : '<p class="text-center text-muted py-3">No favorites yet</p>';

    emergencyList.innerHTML = emergencyContacts.length
      ? emergencyContacts.map(function (contact) {
          return createSidebarCard(contact);
        }).join("")
      : '<p class="text-center text-muted py-3">No emergency contacts</p>';
  }

  function createSidebarCard(contact) {
    return (
      '<div class="sidebar-contact-card" data-id="' +
        escapeHTML(contact.id) + '">' +

        '<div class="sidebar-contact-avatar">' +
          getAvatarHTML(contact) +
        '</div>' +

        '<div class="sidebar-contact-info">' +
          '<h5>' + escapeHTML(contact.name) + '</h5>' +
          '<p>' + escapeHTML(contact.phone) + '</p>' +
        '</div>' +

        '<button type="button" class="sidebar-call-btn" ' +
          'title="Call" data-action="call">' +
          '<i class="fas fa-phone"></i>' +
        '</button>' +

      '</div>'
    );
  }

  // =========================================
  // 9. UPDATE DASHBOARD COUNTERS
  // =========================================

  function updateCounters() {
    var favorites = contacts.filter(function (contact) {
      return contact.favorite;
    }).length;

    var emergency = contacts.filter(function (contact) {
      return contact.emergency;
    }).length;

    if (totalContacts) {
      totalContacts.textContent = contacts.length;
    }

    if (favoritesCount) {
      favoritesCount.textContent = favorites;
    }

    if (emergencyCount) {
      emergencyCount.textContent = emergency;
    }

    if (contactsCount) {
      contactsCount.textContent = contacts.length;
    }
  }

  // =========================================
  // 10. RESET FORM
  // =========================================

  function resetForm() {
    contactForm.reset();

    editingId = null;
    selectedPhoto = "";

    if (photoPreview) {
      photoPreview.innerHTML = '<i class="fas fa-user"></i>';
    }

    if (photoInput) {
      photoInput.value = "";
    }

    if (modalTitle) {
      modalTitle.textContent = "Add New Contact";
    }

    saveContactBtn.classList.remove("d-none");
    updateContactBtn.classList.add("d-none");
  }

  // =========================================
  // 11. ADD CONTACT
  // =========================================

  function addContact() {
    if (!contactForm.checkValidity()) {
      contactForm.reportValidity();
      return;
    }

    var newContact = {
      id: generateId(),
      name: fullNameInput.value.trim(),
      phone: phoneNumberInput.value.trim(),
      email: emailAddressInput.value.trim(),
      address: addressInput.value.trim(),
      group: groupInput.value || "other",
      notes: notesInput.value.trim(),
      favorite: isFavoriteInput.checked,
      emergency: isEmergencyInput.checked,
      photo: selectedPhoto
    };

    contacts.push(newContact);

    if (!saveContacts()) {
      contacts.pop();
      return;
    }

    renderContacts();
    resetForm();

    if (contactModal) {
      contactModal.hide();
    }

    showMessage("Contact added successfully!", "success");
  }

  saveContactBtn.addEventListener("click", addContact);

  // =========================================
  // 12. EDIT CONTACT
  // =========================================

  function editContact(contactId) {
    var contact = contacts.find(function (item) {
      return item.id === contactId;
    });

    if (!contact) {
      return;
    }

    editingId = contactId;

    fullNameInput.value = contact.name || "";
    phoneNumberInput.value = contact.phone || "";
    emailAddressInput.value = contact.email || "";
    addressInput.value = contact.address || "";
    groupInput.value = contact.group || "other";
    notesInput.value = contact.notes || "";

    isFavoriteInput.checked = !!contact.favorite;
    isEmergencyInput.checked = !!contact.emergency;

    selectedPhoto = contact.photo || "";

    if (photoPreview) {
      photoPreview.innerHTML = selectedPhoto
        ? '<img src="' + escapeHTML(selectedPhoto) +
          '" alt="Contact photo" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">'
        : '<i class="fas fa-user"></i>';
    }

    if (modalTitle) {
      modalTitle.textContent = "Update Contact";
    }

    saveContactBtn.classList.add("d-none");
    updateContactBtn.classList.remove("d-none");

    if (contactModal) {
      contactModal.show();
    }
  }

  // =========================================
  // 13. UPDATE CONTACT
  // =========================================

  function updateContact() {
    if (!contactForm.checkValidity()) {
      contactForm.reportValidity();
      return;
    }

    var index = contacts.findIndex(function (contact) {
      return contact.id === editingId;
    });

    if (index === -1) {
      return;
    }

    var oldContact = Object.assign({}, contacts[index]);

    contacts[index] = {
      id: editingId,
      name: fullNameInput.value.trim(),
      phone: phoneNumberInput.value.trim(),
      email: emailAddressInput.value.trim(),
      address: addressInput.value.trim(),
      group: groupInput.value || "other",
      notes: notesInput.value.trim(),
      favorite: isFavoriteInput.checked,
      emergency: isEmergencyInput.checked,
      photo: selectedPhoto
    };

    if (!saveContacts()) {
      contacts[index] = oldContact;
      return;
    }

    renderContacts();
    resetForm();

    if (contactModal) {
      contactModal.hide();
    }

    showMessage("Contact updated successfully!", "success");
  }

  updateContactBtn.addEventListener("click", updateContact);

  // =========================================
  // 14. DELETE CONTACT
  // =========================================

  function deleteContact(contactId) {
    var contact = contacts.find(function (item) {
      return item.id === contactId;
    });

    if (!contact) {
      return;
    }

    function confirmDelete() {
      var oldContacts = contacts.slice();

      contacts = contacts.filter(function (item) {
        return item.id !== contactId;
      });

      if (!saveContacts()) {
        contacts = oldContacts;
        return;
      }

      renderContacts();
      showMessage("Contact deleted successfully!", "success");
    }

    if (window.Swal) {
      Swal.fire({
        title: "Delete Contact?",
        text: "Are you sure you want to delete " + contact.name + "?",
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Yes, delete",
        cancelButtonText: "Cancel"
      }).then(function (result) {
        if (result.isConfirmed) {
          confirmDelete();
        }
      });
    } else if (confirm("Are you sure you want to delete this contact?")) {
      confirmDelete();
    }
  }

  // =========================================
  // 15. CALL, EMAIL, FAVORITE AND EMERGENCY
  // =========================================

  function handleAction(event) {
    var button = event.target.closest("[data-action]");

    if (!button) {
      return;
    }

    var card = button.closest("[data-id]");

    if (!card) {
      return;
    }

    var contactId = card.getAttribute("data-id");
    var action = button.getAttribute("data-action");

    var contact = contacts.find(function (item) {
      return item.id === contactId;
    });

    if (!contact) {
      return;
    }

    if (action === "call") {
      window.location.href = "tel:" + contact.phone.replace(/[^\d+]/g, "");
    }

    else if (action === "email") {
      if (contact.email) {
        window.location.href = "mailto:" + contact.email;
      } else {
        showMessage("This contact does not have an email address.", "info");
      }
    }

    else if (action === "favorite") {
      contact.favorite = !contact.favorite;
      saveContacts();
      renderContacts();
    }

    else if (action === "emergency") {
      contact.emergency = !contact.emergency;
      saveContacts();
      renderContacts();
    }

    else if (action === "edit") {
      editContact(contactId);
    }

    else if (action === "delete") {
      deleteContact(contactId);
    }
  }

  rowData.addEventListener("click", handleAction);
  favoritesList.addEventListener("click", handleAction);
  emergencyList.addEventListener("click", handleAction);

  // =========================================
  // 16. SEARCH CONTACTS
  // =========================================

  if (searchInput) {
    searchInput.addEventListener("input", function () {
      renderContacts();
    });
  }

  // =========================================
  // 17. UPLOAD CONTACT PHOTO
  // =========================================

  if (photoInput) {
    photoInput.addEventListener("change", function () {
      var file = photoInput.files[0];

      if (!file) {
        return;
      }

      if (!file.type.startsWith("image/")) {
        showMessage("Please select a valid image.", "error");
        photoInput.value = "";
        return;
      }

      var reader = new FileReader();

      reader.onload = function (event) {
        selectedPhoto = event.target.result;

        if (photoPreview) {
          photoPreview.innerHTML =
            '<img src="' + selectedPhoto +
            '" alt="Contact photo" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">';
        }
      };

      reader.onerror = function () {
        showMessage("Could not load the selected image.", "error");
      };

      reader.readAsDataURL(file);
    });
  }

  // =========================================
  // 18. MODAL EVENTS
  // =========================================

  if (addContactBtn) {
    addContactBtn.addEventListener("click", function () {
      resetForm();
    });
  }

  if (modalElement) {
    modalElement.addEventListener("hidden.bs.modal", function () {
      resetForm();
    });
  }

  // =========================================
  // 19. START CONTACTHUB
  // =========================================

  loadContacts();

  console.log("ContactHub JavaScript loaded successfully!");

});
