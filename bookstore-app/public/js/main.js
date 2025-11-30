$(document).ready(function () {
    $('.delete-book').on('click', function (e) {
      e.preventDefault();
      const id = $(this).attr('data-id');
      if (!id) return;
  
      // Get CSRF token from meta tag
      const csrfToken = $('meta[name="csrf-token"]').attr('content');
      if (!csrfToken) {
        alert('CSRF token missing. Please refresh the page and try again.');
        return;
      }
  
      // Use current window location to ensure same protocol (http/https)
      const baseUrl = window.location.origin;
      const deleteUrl = baseUrl + '/book/' + id;
  
      $.ajax({
        type: 'DELETE',
        url: deleteUrl,
        headers: {
          'X-CSRF-Token': csrfToken,
          'Accept': 'application/json' // Request JSON response
        },
        success: function (data) {
          // Book deleted successfully
          if (data.success) {
            alert('Book deleted successfully');
          window.location.href = '/';
          } else {
            alert('Delete failed: ' + (data.message || 'Unknown error'));
          }
        },
        error: function (err) {
          console.log('Delete error:', err);
          // Check if the delete actually succeeded (sometimes errors occur after success)
          // If we get a 200 but with an error, the delete likely succeeded
          if (err.status === 0 || err.statusText === 'error') {
            // Likely a network/protocol error, but delete may have succeeded
            // Check if we're still on the page - if so, refresh to see if book is gone
            console.log('Network error occurred, but delete may have succeeded. Refreshing page...');
            window.location.href = '/';
          } else {
            const errorMsg = err.responseJSON?.message || err.statusText || 'Unknown error';
            alert('Delete failed: ' + errorMsg);
          }
        }
      });
    });

    // Profile picture upload - auto-submit on file selection
    $('#profilePicture').on('change', function() {
      const form = $('#profilePictureForm');
      if (form.length) {
        form.submit();
      }
    });

    // File size validation for book cover images (2MB limit)
    $('input[type="file"][name="coverImage"]').on('change', function() {
      const file = this.files[0];
      if (file) {
        const maxSize = 2 * 1024 * 1024; // 2MB in bytes
        if (file.size > maxSize) {
          alert('File is too large. Maximum file size is 2MB. Please choose a smaller file.');
          $(this).val(''); // Clear the file input
          return false;
        }
      }
    });

    // Form submission validation for file size
    $('.add-book-form, .edit-book-form').on('submit', function(e) {
      const fileInput = $(this).find('input[type="file"][name="coverImage"]');
      if (fileInput.length && fileInput[0].files.length > 0) {
        const file = fileInput[0].files[0];
        const maxSize = 2 * 1024 * 1024; // 2MB in bytes
        if (file.size > maxSize) {
          e.preventDefault();
          alert('File is too large. Maximum file size is 2MB. Please choose a smaller file.');
          return false;
        }
      }
    });
  });
  