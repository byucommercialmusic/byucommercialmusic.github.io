(function () {
  "use strict";

  var C = window.CM_CONFIG;
  var MAX_BYTES = C.maxZipMB * 1000 * 1000;
  var WORKS = [1, 2, 3];

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };

  var ROLES = [
    "Composer / songwriter (music)", "Lyricist", "Arranger / orchestrator",
    "Lead vocalist", "Background vocalist", "Instrumentalist",
    "Programming / MIDI / sound design", "Producer", "Recording engineer",
    "Mixing engineer", "Mastering engineer"
  ];
  var KINDS = [
    "Original song with lyrics", "Original instrumental", "Film, game or media cue",
    "Jingle or commercial music", "Arrangement of an existing work",
    "Performance of an existing work (cover)", "Engineering or production of someone else's music", "Other"
  ];
  var SHOWS = [
    "Performance on my instrument or voice",
    "Production, songwriting or technical ability",
    "Both performance and production / writing"
  ];
  var QUESTIONS = [
    { key: "notOriginal", q: "Is any part of this piece not your own original writing?",
      hint: "For example a cover, an arrangement of an existing song, or a traditional or public-domain tune.",
      detail: "What existing material does it use, and who wrote it?" },
    { key: "outsideHelp", q: "Did anyone else produce, record, mix or master this recording?",
      hint: "Include teachers, studios, and paid or volunteer engineers and producers.",
      detail: "Who, and what exactly did they do?" },
    { key: "ai", q: "Were any AI tools used in making this piece?",
      hint: "For example AI-generated music, lyrics, vocals or stems, or AI-assisted mixing or mastering.",
      detail: "Which tools, and for what?" },
    { key: "loops", q: "Does it use pre-made loops, sample packs or construction kits?",
      hint: "Playing or programming your own parts with virtual instruments does not count.",
      detail: "Which parts are pre-made, and from where?" }
  ];

  // ---------- Build the three work cards ----------

  function options(list) {
    return '<option value="">Choose one</option>' +
      list.map(function (o) { return "<option>" + esc(o) + "</option>"; }).join("");
  }

  function workCard(i) {
    var p = "w" + i + "-";
    var q = QUESTIONS.map(function (qu) {
      var id = p + qu.key;
      return '' +
        '<div class="field" id="' + id + '" role="radiogroup" aria-labelledby="' + id + '-l">' +
          '<span class="group-label" id="' + id + '-l">' + esc(qu.q) + ' <span class="req">*</span></span>' +
          '<p class="hint">' + esc(qu.hint) + '</p>' +
          '<div class="inline">' +
            '<label class="choice"><input type="radio" name="' + id + '" value="no"><span>No</span></label>' +
            '<label class="choice"><input type="radio" name="' + id + '" value="yes"><span>Yes</span></label>' +
          '</div>' +
          '<div class="detail" id="' + id + '-detailWrap" hidden>' +
            '<label for="' + id + '-detail">' + esc(qu.detail) + ' <span class="req">*</span></label>' +
            '<textarea id="' + id + '-detail" rows="2"></textarea>' +
          '</div>' +
          '<p class="err" id="' + id + '-err"></p>' +
        '</div>';
    }).join("");

    return '' +
    '<fieldset class="work" id="work' + i + '">' +
      '<legend>Work ' + i + ' <small class="optional-tag" hidden>(optional for jazz)</small></legend>' +

      '<div class="grid two">' +
        '<div class="field"><label for="' + p + 'title">Title <span class="req">*</span></label>' +
          '<input id="' + p + 'title" type="text"><p class="err" id="' + p + 'title-err"></p></div>' +
        '<div class="field"><label for="' + p + 'style">Style or genre <span class="req">*</span></label>' +
          '<input id="' + p + 'style" type="text" placeholder="e.g. Pop, film underscore, jazz, EDM, orchestral">' +
          '<p class="err" id="' + p + 'style-err"></p></div>' +
      '</div>' +

      '<div class="field"><label for="' + p + 'file">Recording (audio or video file) <span class="req">*</span></label>' +
        '<p class="hint">Upload the file itself, not a link. <strong>MP3, M4A, WAV, MP4 or MOV only.</strong> Export or convert other formats (AIFF, FLAC and so on) to one of these first.</p>' +
        '<input id="' + p + 'file" type="file" accept=".mp3,.m4a,.wav,.mp4,.mov,audio/mpeg,audio/mp4,audio/wav,video/mp4,video/quicktime">' +
        '<p class="picked" id="' + p + 'file-picked"></p><p class="err" id="' + p + 'file-err"></p></div>' +

      '<div class="grid two">' +
        '<div class="field"><label for="' + p + 'kind">Type of work <span class="req">*</span></label>' +
          '<select id="' + p + 'kind">' + options(KINDS) + '</select><p class="err" id="' + p + 'kind-err"></p></div>' +
        '<div class="field perf-only" hidden><label for="' + p + 'shows">This example mainly shows <span class="req">*</span></label>' +
          '<select id="' + p + 'shows">' + options(SHOWS) + '</select><p class="err" id="' + p + 'shows-err"></p></div>' +
      '</div>' +

      '<div class="field"><label for="' + p + 'desc">Brief description <span class="req">*</span></label>' +
        '<p class="hint">What it is, what it was written or recorded for, and what you want the faculty to notice.</p>' +
        '<textarea id="' + p + 'desc" rows="3"></textarea><p class="err" id="' + p + 'desc-err"></p></div>' +

      '<div class="field" id="' + p + 'roles" role="group" aria-labelledby="' + p + 'roles-l">' +
        '<span class="group-label" id="' + p + 'roles-l">What you did on this piece <span class="req">*</span></span>' +
        '<p class="hint">Check only what you personally did.</p>' +
        '<div class="checks">' + ROLES.map(function (r) {
          return '<label class="choice"><input type="checkbox" name="' + p + 'roles" value="' + esc(r) + '"><span>' + esc(r) + '</span></label>';
        }).join("") + '</div>' +
        '<p class="err" id="' + p + 'roles-err"></p></div>' +

      '<div class="field"><label for="' + p + 'played">Instruments and voices you performed</label>' +
        '<p class="hint">Leave blank if you did not perform on it.</p>' +
        '<input id="' + p + 'played" type="text" placeholder="e.g. Lead vocal, acoustic guitar, all keyboards">' +
        '<p class="err" id="' + p + 'played-err"></p></div>' +

      '<div class="field"><label for="' + p + 'tech">Technology used <span class="req">*</span></label>' +
        '<p class="hint">DAW, virtual instruments, notable plugins, microphones and interface, and where it was recorded.</p>' +
        '<textarea id="' + p + 'tech" rows="2"></textarea><p class="err" id="' + p + 'tech-err"></p></div>' +

      '<div class="field" id="' + p + 'collabs">' +
        '<span class="group-label">Everyone else who worked on it</span>' +
        '<p class="hint">One line per person: performers, co-writers, producers, engineers. Leave empty if you did everything yourself.</p>' +
        '<div class="collab-list"></div>' +
        '<button type="button" class="btn small add-collab" data-work="' + i + '">Add a person</button>' +
        '<p class="err" id="' + p + 'collabs-err"></p></div>' +

      q +

      '<div class="field"><label for="' + p + 'scores">Score, chart, lead sheet or lyric sheet</label>' +
        '<p class="hint">Optional but highly encouraged. <strong>PDF only.</strong> You can select several files.</p>' +
        '<input id="' + p + 'scores" type="file" accept=".pdf,application/pdf" multiple>' +
        '<p class="picked" id="' + p + 'scores-picked"></p><p class="err" id="' + p + 'scores-err"></p></div>' +

      '<div class="field"><label for="' + p + 'link">Link to supplemental material</label>' +
        '<p class="hint">Optional. Links are for extras only; the recording itself must be uploaded above.</p>' +
        '<input id="' + p + 'link" type="url" placeholder="https://"><p class="err" id="' + p + 'link-err"></p></div>' +
    '</fieldset>';
  }

  $("#works").innerHTML = WORKS.map(workCard).join("");

  // ---------- Static text from config ----------

  $("#deadline").textContent = C.deadlineText;
  $("#reqLink").href = C.requirementsUrl;
  $("#jazzLink").href = C.jazzUrl;
  $("#boxBtn").href = C.boxUploadUrl;
  $("#contactPhone").textContent = C.contactPhone;
  $("#contactEmail").textContent = C.contactEmail;
  $("#contactEmail").href = "mailto:" + C.contactEmail;

  // ---------- Small helpers ----------

  function val(id) { var e = document.getElementById(id); return e ? e.value.trim() : ""; }
  function radio(name) { var e = $('input[name="' + name + '"]:checked'); return e ? e.value : ""; }
  function files(id) { return Array.prototype.slice.call(document.getElementById(id).files || []); }
  function mb(bytes) {
    return bytes >= 1e6 ? (bytes / 1e6).toFixed(bytes >= 1e8 ? 0 : 1) + " MB" : Math.max(1, Math.round(bytes / 1e3)) + " KB";
  }
  function ext(name) { var m = /\.[A-Za-z0-9]{1,8}$/.exec(name); return m ? m[0].toLowerCase() : ""; }
  // Safe for Windows, macOS and Box file names.
  function clean(s, max) {
    s = String(s);
    try { s = s.normalize("NFC"); } catch (e) { /* keep as typed */ }
    // Control, invisible formatting and private-use characters, then the reserved punctuation.
    s = s.replace(/[\udb80-\udbff][\udc00-\udfff]/g, " ")
      .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ue000-\uf8ff\ufeff\ufff0-\uffff<>:"\/\\|?*]/g, " ").replace(/\s+/g, " ").replace(/^[ .]+|[ .]+$/g, "");
    return s.slice(0, max || 60).trim() || "Untitled";
  }
  function lettersOnly(s) {
    try { return s.replace(/[^\p{L}\p{N}]/gu, ""); } catch (e) { return s.replace(/[^A-Za-z0-9]/g, ""); }
  }
  function track() { return radio("track"); }
  function allFiles() {
    var list = files("resume").concat(files("supporting"));
    WORKS.forEach(function (i) { list = list.concat(files("w" + i + "-file"), files("w" + i + "-scores")); });
    return list;
  }
  function workStarted(i) {
    var p = "w" + i + "-";
    return !!(val(p + "title") || files(p + "file").length || val(p + "desc"));
  }
  function workRequired(i) { return track() !== "Jazz Performance" || i === 1 || workStarted(i); }

  // ---------- Live behaviour ----------

  function updateMeter() {
    var total = allFiles().reduce(function (s, f) { return s + f.size; }, 0);
    var fill = $("#meterFill");
    if (DIRECT) { // direct upload has no total size limit
      fill.parentNode.hidden = true;
      $("#meterText").textContent = total ? "Files selected: " + mb(total) + "." : "No files selected yet.";
      return total;
    }
    fill.style.width = Math.min(100, (total / MAX_BYTES) * 100) + "%";
    fill.classList.toggle("over", total >= MAX_BYTES);
    $("#meterText").textContent = total >= MAX_BYTES
      ? "Your files total " + mb(total) + ", which is over the " + C.maxZipMB + " MB limit. Use smaller files (for example MP3 instead of WAV, or lower-resolution video)."
      : "Files selected: " + mb(total) + " of " + C.maxZipMB + " MB allowed.";
    if (!total) $("#meterText").textContent = "No files selected yet. Your files must total under " + C.maxZipMB + " MB.";
    return total;
  }

  function showPicked(input) {
    var out = document.getElementById(input.id + "-picked");
    if (!out) return;
    var fs = Array.prototype.slice.call(input.files || []);
    out.textContent = fs.map(function (f) { return f.name + " (" + mb(f.size) + ")"; }).join(", ");
  }

  function applyTrack() {
    var t = track();
    $("#jazzNote").hidden = t !== "Jazz Performance";
    $$(".perf-only").forEach(function (e) { e.hidden = t !== "Performance"; });
    $$(".optional-tag").forEach(function (e, idx) { e.hidden = !(t === "Jazz Performance" && idx > 0); });
  }

  function addCollab(i) {
    var row = document.createElement("div");
    row.className = "collab-row";
    row.innerHTML =
      '<input type="text" class="c-name" aria-label="Name" placeholder="Name">' +
      '<input type="text" class="c-role" aria-label="What they did" placeholder="What they did (e.g. drums, co-writer, mixed)">' +
      '<button type="button" class="btn small remove-collab">Remove</button>';
    $("#w" + i + "-collabs .collab-list").appendChild(row);
    row.querySelector(".c-name").focus();
  }

  var dirty = false;
  var built = false;

  document.addEventListener("change", function (e) {
    var t = e.target;
    dirty = true;
    if (t.type === "file") { showPicked(t); updateMeter(); }
    if (t.name === "track") applyTrack();
    if (t.type === "radio" && /^w\d-/.test(t.name)) {
      $("#" + t.name + "-detailWrap").hidden = t.value !== "yes";
    }
  });
  document.addEventListener("input", function () { dirty = true; });
  document.addEventListener("click", function (e) {
    if (e.target.classList.contains("add-collab")) addCollab(e.target.getAttribute("data-work"));
    if (e.target.classList.contains("remove-collab")) e.target.parentNode.remove();
  });
  window.addEventListener("beforeunload", function (e) {
    if (dirty && !built) { e.preventDefault(); e.returnValue = ""; }
  });

  // ---------- Validation ----------

  var PDF_HELP = "Documents must be PDFs. In Word, Pages or Google Docs, choose File → Export (or Download) as PDF, then choose the PDF here.";
  var REC_OK = /\.(mp3|m4a|wav|mp4|mov)$/i;
  var REC_HELP = "Export it from your audio or video software as MP3, M4A or WAV (audio) or MP4 or MOV (video), then choose that file here.";
  function notPdf(list) {
    return list.filter(function (f) { return !/\.pdf$/i.test(f.name); }).map(function (f) { return f.name; });
  }

  function clearErrors() {
    $$(".err").forEach(function (e) { e.textContent = ""; });
    $$(".invalid").forEach(function (e) { e.classList.remove("invalid"); });
    $$("[aria-invalid]").forEach(function (e) { e.removeAttribute("aria-invalid"); });
    $("#errors").hidden = true;
    $("#errors").innerHTML = "";
  }

  function validate() {
    var errors = [];
    function bad(id, msg, summary) {
      var el = document.getElementById(id);
      var err = document.getElementById(id + "-err");
      if (err) err.textContent = msg;
      if (el) {
        if (/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) el.setAttribute("aria-invalid", "true");
        var f = el.classList.contains("field") ? el : el.closest(".field");
        if (f) f.classList.add("invalid");
      }
      errors.push({ id: id, msg: summary || msg });
    }
    function need(id, label, prefix) {
      if (!val(id)) bad(id, "Enter " + label + ".", (prefix || "") + "Enter " + label + ".");
    }

    need("firstName", "your first name");
    need("lastName", "your last name");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(val("email"))) bad("email", "Enter a valid email address.");
    need("instrument", "your instrument or studio");
    if (!val("status")) bad("status", "Choose how you are applying.");
    if (!track()) bad("track", "Choose your track.");

    var shows = [];
    WORKS.forEach(function (i) {
      if (!workRequired(i)) return;
      var p = "w" + i + "-", w = "Work " + i + ": ";
      need(p + "title", "a title", w);
      need(p + "style", "a style or genre", w);
      var f = files(p + "file")[0];
      if (!f) bad(p + "file", "Choose the recording file.", w + "Choose the recording file.");
      else if (!f.size) bad(p + "file", "This file is empty.", w + "The recording file is empty.");
      else if (!REC_OK.test(f.name)) bad(p + "file", "“" + f.name + "” is not an MP3, M4A, WAV, MP4 or MOV file. " + REC_HELP, w + "The recording must be an MP3, M4A, WAV, MP4 or MOV file.");
      if (!val(p + "kind")) bad(p + "kind", "Choose the type of work.", w + "Choose the type of work.");
      if (track() === "Performance") {
        if (!val(p + "shows")) bad(p + "shows", "Choose what this example shows.", w + "Choose what this example shows.");
        else shows.push(val(p + "shows"));
      }
      need(p + "desc", "a brief description", w);
      if (!$$('input[name="' + p + 'roles"]:checked').length) {
        bad(p + "roles", "Check at least one thing you did.", w + "Check at least one thing you did.");
      }
      need(p + "tech", "the technology used", w);
      $$("#" + p + "collabs .collab-row").forEach(function (row) {
        var n = row.querySelector(".c-name").value.trim(), r = row.querySelector(".c-role").value.trim();
        if ((n || r) && !(n && r) && !document.getElementById(p + "collabs-err").textContent) {
          bad(p + "collabs", "Give both a name and what they did for each person.", w + "Complete each collaborator line.");
        }
      });
      QUESTIONS.forEach(function (qu) {
        var id = p + qu.key, a = radio(id);
        if (!a) bad(id, "Answer yes or no.", w + "Answer: " + qu.q);
        else if (a === "yes" && !val(id + "-detail")) bad(id, "Please give the details.", w + "Give details for: " + qu.q);
      });
      var badScores = notPdf(files(p + "scores"));
      if (badScores.length) bad(p + "scores", "Not a PDF: " + badScores.join(", ") + ". " + PDF_HELP, w + "Scores and charts must be PDFs.");
      var link = val(p + "link");
      if (link && !/^https?:\/\/\S+\.\S+/.test(link)) bad(p + "link", "Enter a full web address starting with https://", w + "Fix the supplemental link.");
    });

    if (track() === "Performance" && shows.length === 3) {
      var perf = shows.filter(function (s) { return s !== SHOWS[1]; }).length;
      var prod = shows.filter(function (s) { return s !== SHOWS[0]; }).length;
      if (!perf) bad("w1-shows", "At least one work must show performance on your instrument or voice.",
        "Performance track: at least one work must show performance on your instrument or voice.");
      if (!prod) bad("w1-shows", "At least one work must show production, songwriting or technical ability.",
        "Performance track: at least one work must show production, songwriting or technical ability.");
    }

    var r = files("resume")[0];
    if (!r) bad("resume", "Choose your résumé document.");
    else if (!r.size) bad("resume", "This file is empty.");
    else if (notPdf([r]).length) bad("resume", PDF_HELP, "Your résumé must be a PDF.");
    var badSupport = notPdf(files("supporting"));
    if (badSupport.length) bad("supporting", "Not a PDF: " + badSupport.join(", ") + ". " + PDF_HELP, "Supporting documents must be PDFs.");
    need("software", "the software you work in");

    if (updateMeter() >= MAX_BYTES && !DIRECT) {
      errors.push({ id: "meterText", msg: "Your files are over the " + C.maxZipMB + " MB limit." });
    }
    if (!$("#certify").checked) bad("certify", "Check the box to certify your submission.");
    return errors;
  }

  function showErrors(errors) {
    var box = $("#errors");
    box.innerHTML = "<h3>" + errors.length + (errors.length === 1 ? " thing needs" : " things need") +
      " fixing before you can finish</h3><ul>" +
      errors.map(function (e) { return '<li><a href="#' + esc(e.id) + '">' + esc(e.msg) + "</a></li>"; }).join("") + "</ul>";
    box.hidden = false;
    box.focus();
    box.scrollIntoView({ block: "center" });
  }

  $("#errors").addEventListener("click", function (e) {
    if (e.target.tagName !== "A") return;
    e.preventDefault();
    var el = document.getElementById(e.target.getAttribute("href").slice(1));
    if (!el) return;
    el.scrollIntoView({ block: "center" });
    var focusable = /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName) ? el : el.querySelector("input,select,textarea");
    if (focusable) focusable.focus({ preventScroll: true });
  });

  // ---------- Collect answers ----------

  function duration(file) {
    return new Promise(function (resolve) {
      var isVideo = /^video\//.test(file.type) || /\.(mp4|mov|m4v)$/i.test(file.name);
      var el = document.createElement(isVideo ? "video" : "audio");
      var url = URL.createObjectURL(file);
      var finish = function (v) { URL.revokeObjectURL(url); resolve(v); };
      var timer = setTimeout(function () { finish(null); }, 4000);
      el.preload = "metadata";
      el.onloadedmetadata = function () {
        clearTimeout(timer);
        finish(isFinite(el.duration) ? Math.round(el.duration) : null);
      };
      el.onerror = function () { clearTimeout(timer); finish(null); };
      el.src = url;
    });
  }

  async function collect() {
    var first = val("firstName"), last = val("lastName");
    var data = {
      form: "BYU Commercial Music portfolio",
      formVersion: 1,
      created: new Date().toISOString(),
      applicant: {
        firstName: first, lastName: last, email: val("email"), phone: val("phone"),
        instrument: val("instrument"), applyingAs: val("status")
      },
      track: track(),
      background: { software: val("software"), training: val("background") },
      works: [],
      resumeFile: "",
      supportingFiles: [],
      certified: $("#certify").checked
    };
    var entries = [];

    for (var n = 0; n < WORKS.length; n++) {
      var i = WORKS[n];
      if (!workRequired(i)) continue;
      var p = "w" + i + "-";
      var base = "Work " + i + " - " + clean(val(p + "title"), 60);
      var rec = files(p + "file")[0];
      var recName = base + ext(rec.name);
      entries.push({ name: recName, blob: rec });

      var scoreFiles = files(p + "scores");
      var scoreNames = scoreFiles.map(function (f, k) {
        var nm = base + " - score" + (scoreFiles.length > 1 ? " " + (k + 1) : "") + ext(f.name);
        entries.push({ name: nm, blob: f });
        return nm;
      });

      var work = {
        number: i,
        title: val(p + "title"),
        style: val(p + "style"),
        type: val(p + "kind"),
        shows: track() === "Performance" ? val(p + "shows") : "",
        description: val(p + "desc"),
        applicantRoles: $$('input[name="' + p + 'roles"]:checked').map(function (c) { return c.value; }),
        applicantPerformed: val(p + "played"),
        technology: val(p + "tech"),
        collaborators: $$("#" + p + "collabs .collab-row").map(function (row) {
          return { name: row.querySelector(".c-name").value.trim(), role: row.querySelector(".c-role").value.trim() };
        }).filter(function (c) { return c.name; }),
        recordingFile: recName,
        originalFileName: rec.name,
        fileSizeBytes: rec.size,
        durationSeconds: await duration(rec),
        scoreFiles: scoreNames,
        supplementalLink: val(p + "link")
      };
      QUESTIONS.forEach(function (qu) {
        var a = radio(p + qu.key);
        work[qu.key] = { answer: a, details: a === "yes" ? val(p + qu.key + "-detail") : "" };
      });
      data.works.push(work);
    }

    var res = files("resume")[0];
    data.resumeFile = "Resume - " + clean(first + " " + last, 60) + ext(res.name);
    entries.push({ name: data.resumeFile, blob: res });

    files("supporting").forEach(function (f) {
      var nm = "Supporting - " + clean(f.name.replace(/\.[A-Za-z0-9]{1,8}$/, ""), 80) + ext(f.name);
      data.supportingFiles.push(nm);
      entries.push({ name: nm, blob: f });
    });

    return { data: data, entries: entries };
  }

  // ---------- Human-readable credits document ----------

  function creditsHtml(d) {
    var a = d.applicant;
    var row = function (k, v) { return v ? "<tr><th>" + esc(k) + "</th><td>" + esc(v).replace(/\n/g, "<br>") + "</td></tr>" : ""; };
    var time = function (s) { return s == null ? "" : Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); };
    var works = d.works.map(function (w) {
      var qs = QUESTIONS.map(function (qu) {
        var x = w[qu.key];
        return row(qu.q, x.answer === "yes" ? "YES. " + x.details : "No");
      }).join("");
      var collabs = w.collaborators.length
        ? w.collaborators.map(function (c) { return c.name + ": " + c.role; }).join("\n")
        : "None listed (applicant did everything)";
      return "<h2>Work " + w.number + ": " + esc(w.title) + "</h2><table>" +
        row("File", w.recordingFile) + row("Length", time(w.durationSeconds)) +
        row("Style", w.style) + row("Type", w.type) + row("Mainly shows", w.shows) +
        row("Description", w.description) +
        row("Applicant's roles", w.applicantRoles.join(", ")) +
        row("Applicant performed", w.applicantPerformed) +
        row("Technology", w.technology) +
        row("Others involved", collabs) + qs +
        row("Scores / charts", w.scoreFiles.join("\n")) +
        row("Supplemental link", w.supplementalLink) + "</table>";
    }).join("");

    return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>' +
      esc(a.lastName + ", " + a.firstName) + ' - Commercial Music portfolio</title><style>' +
      'body{font-family:Helvetica,Arial,sans-serif;max-width:800px;margin:32px auto;padding:0 20px;color:#141414;line-height:1.45}' +
      'h1,h2{color:#002e5d}h2{margin-top:32px;border-top:3px solid #002e5d;padding-top:12px}' +
      'table{border-collapse:collapse;width:100%}th,td{text-align:left;vertical-align:top;padding:6px 10px;border-bottom:1px solid #d0d4d9}' +
      'th{width:32%;font-weight:600}</style></head><body>' +
      "<h1>" + esc(a.lastName + ", " + a.firstName) + "</h1>" +
      "<p>BYU Commercial Music portfolio: credits and summary. Generated " + esc(d.created.slice(0, 10)) + " from the applicant's answers.</p><table>" +
      row("Track", d.track) + row("Instrument / studio", a.instrument) + row("Applying as", a.applyingAs) +
      row("Email", a.email) + row("Phone", a.phone) +
      row("Software", d.background.software) + row("Musical training", d.background.training) +
      row("Résumé", d.resumeFile) + row("Supporting documents", d.supportingFiles.join("\n")) +
      "</table>" + works + "</body></html>";
  }

  // ---------- Build ----------

  var lastUrl = null;
  var lastEntries = null, lastZipName = "";
  var DIRECT = !!(C.uploadServiceUrl && window.CMUpload);
  if (DIRECT) {
    $("#makeBtn").textContent = "Submit my portfolio";
    $("#makeTitle").textContent = "Submit your portfolio";
    $("#makeHint").textContent = "This uploads your files to the Commercial Music submissions folder. Keep this page open until it says your portfolio has been submitted.";
  }

  function setProgress(pct, text) {
    $("#progFill").style.width = pct + "%";
    $("#progText").textContent = text;
  }

  // application.json and the credits page, followed by the applicant's files.
  function allEntries(c) {
    return [
      { name: "application.json", blob: new Blob([JSON.stringify(c.data, null, 2)], { type: "application/json" }) },
      { name: "Credits and Summary.html", blob: new Blob([creditsHtml(c.data)], { type: "text/html" }) }
    ].concat(c.entries);
  }

  async function makeZip(entries) {
    var zip = await window.CMZip.buildZip(entries, function (done, total) {
      var pct = total ? Math.round((done / total) * 100) : 100;
      setProgress(pct, "Packaging your files… " + pct + "%");
    });
    if (!DIRECT && zip.size >= MAX_BYTES) throw new Error("The finished .zip is " + mb(zip.size) + ", over the " + C.maxZipMB + " MB limit.");
    return zip;
  }

  function saveZip(zip, zipName) {
    if (lastUrl) URL.revokeObjectURL(lastUrl);
    lastUrl = URL.createObjectURL(zip);
    window.__cmLastZip = zip; // kept so the download link keeps working
    var again = $("#againBtn");
    again.href = lastUrl;
    again.download = zipName;
    $("#zipName").textContent = zipName;
    $$(".zipNameRepeat").forEach(function (e) { e.textContent = zipName; });
    $("#zipSize").textContent = mb(zip.size);
    again.click();
  }

  async function build() {
    clearErrors();
    var errors = validate();
    if (errors.length) { showErrors(errors); return; }

    // Without the upload service, the applicant finishes on the Box upload
    // page. Open that tab now, while the click still counts as the applicant's
    // own action (browsers block tabs opened later). It shows a short holding
    // message, then goes to Box once the .zip has been downloaded.
    var boxTab = null;
    if (!DIRECT) { try { boxTab = window.open("", "_blank"); } catch (e) { boxTab = null; } }
    if (boxTab) {
      try {
        boxTab.document.title = "Packaging your portfolio…";
        boxTab.document.body.style.cssText = "font-family:Helvetica,Arial,sans-serif;max-width:560px;margin:80px auto;padding:0 24px;color:#141414;line-height:1.5";
        boxTab.document.body.innerHTML = '<h1 style="color:#002e5d;font-size:26px">Packaging your portfolio…</h1>' +
          "<p>Your .zip is being created and will download in a moment. The Box upload page will then open here.</p>" +
          "<p><strong>When it does, drag the .zip from your Downloads onto that page to finish.</strong></p>";
      } catch (e) { /* holding message is optional */ }
    }

    var btn = $("#makeBtn");
    btn.disabled = true;
    $("#progress").hidden = false;
    $("#sent").hidden = true;
    $("#done").hidden = true;
    $("#failNote").hidden = true;
    setProgress(0, DIRECT ? "Getting your files ready…" : "Packaging your files…");

    try {
      var c = await collect();
      var baseName = lettersOnly(c.data.applicant.firstName + c.data.applicant.lastName) + "CommercialMusic";
      var zipName = baseName + ".zip";

      if (DIRECT) {
        try {
          var list = allEntries(c);
          var sent = await window.CMUpload.uploadFiles(list, baseName, C.uploadServiceUrl, function (done, total, name) {
            var pct = total ? Math.floor((done / total) * 100) : 0;
            setProgress(pct, pct >= 100 ? "Finishing… keep this page open." : "Uploading " + name + "… " + pct + "% of your portfolio sent. Keep this page open.");
          });
          setProgress(100, "Submitted.");
          lastEntries = list;
          lastZipName = zipName;
          $("#sentName").textContent = sent.folder;
          $("#sentCount").textContent = sent.count;
          $("#sentSize").textContent = mb(sent.bytes);
          $("#sentWhen").textContent = new Date().toLocaleString();
          var ul = $("#sentList");
          ul.textContent = "";
          list.forEach(function (f) { var li = document.createElement("li"); li.textContent = f.name; ul.appendChild(li); });
          $("#sent").hidden = false;
          built = true;
          $("#sent").scrollIntoView({ block: "start" });
          $("#sent").focus({ preventScroll: true });
          return;
        } catch (upErr) {
          // Fall back to a .zip and the Box upload page.
          $("#failWhy").textContent = (upErr && upErr.message) || "unknown problem";
          $("#failNote").hidden = false;
        }
      }

      c.data.zipFile = zipName;
      var zip = await makeZip(allEntries(c));
      saveZip(zip, zipName);
      built = true;
      setProgress(100, "Done.");
      $("#done").hidden = false;
      $("#autoNote").hidden = !boxTab;
      $("#manualNote").hidden = !!boxTab || DIRECT;
      if (boxTab) {
        var tab = boxTab;
        setTimeout(function () {
          try { tab.opener = null; tab.location.replace(C.boxUploadUrl); } catch (e) { /* button below still works */ }
        }, 1200);
      }
      $("#done").scrollIntoView({ block: "start" });
      $("#done").focus({ preventScroll: true });
    } catch (err) {
      showErrors([{ id: "makeBtn", msg: (err && err.message) || "Something went wrong while preparing your files." }]);
      $("#progress").hidden = true;
      if (boxTab) { try { boxTab.close(); } catch (e) { /* ignore */ } }
    } finally {
      btn.disabled = false;
    }
  }

  // After a direct upload: an optional .zip of exactly what was submitted.
  $("#copyBtn").addEventListener("click", async function () {
    if (!lastEntries) return;
    var b = this;
    b.disabled = true;
    $("#progress").hidden = false;
    try {
      var zip = await makeZip(lastEntries);
      var url = URL.createObjectURL(zip);
      var a = document.createElement("a");
      a.href = url; a.download = lastZipName;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
      setProgress(100, "Copy saved to your Downloads folder.");
    } catch (err) {
      setProgress(0, "The copy could not be made: " + ((err && err.message) || "unknown problem"));
    } finally {
      b.disabled = false;
    }
  });

  $("#form").addEventListener("submit", function (e) { e.preventDefault(); build(); });
  document.addEventListener("input", function () { if (built) built = false; });

  applyTrack();
  updateMeter();
})();
