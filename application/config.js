// Settings for the Commercial Music portfolio form.
// Change these each cycle; nothing else needs editing.
window.CM_CONFIG = {
  // Where applicants upload the finished .zip (the Box upload link from the
  // Commercial Music auditions page).
  boxUploadUrl: "https://byu.app.box.com/f/0b4a45f776d042a883ad4f33c9e6bc1b",

  // Address of the upload service (the Cloudflare Worker). When this is set,
  // the form uploads the .zip to Box by itself and only falls back to the Box
  // upload page above if that fails. Leave it "" to always use the Box page.
  uploadServiceUrl: "https://cm-upload.byucommercialmusic.workers.dev",

  // Shown at the top of the form.
  deadlineText: "December 1",

  // The .zip must be smaller than this (megabytes, 1 MB = 1,000,000 bytes).
  maxZipMB: 500,

  requirementsUrl: "https://music.byu.edu/Undergraduate/auditions/commercial-music",
  jazzUrl: "https://music.byu.edu/Undergraduate/auditions/jazz-performance-auditions",

  contactEmail: "musicadmissions@byu.edu",
  contactPhone: "801-422-2660"
};
