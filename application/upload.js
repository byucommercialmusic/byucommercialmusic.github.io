// Direct upload of an applicant's files to Box.
//
// The page asks the upload service (config.js: uploadServiceUrl) for a
// short-lived pass that can only upload into one new, empty folder, and sends
// each file straight from this browser to Box. When every file is in, it
// tells the service, which names the folder after the applicant. That folder
// name is the only thing about the applicant sent to the upload service.
(function () {
  "use strict";

  var UPLOAD = "https://upload.box.com/api/2.0";
  var SIMPLE_LIMIT = 20 * 1000 * 1000; // Box needs at least 20 MB for a chunked upload

  function fail(msg, status, code) {
    var e = new Error(msg);
    e.status = status || 0;
    e.code = code || "";
    return e;
  }

  function ask(serviceUrl, path, body) {
    return fetch(serviceUrl.replace(/\/+$/, "") + path, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body || {})
    }).catch(function () { throw fail("the upload service could not be reached"); });
  }

  // folderId is given only when renewing the pass for an upload already under way.
  async function getPass(serviceUrl, folderId) {
    var res = await ask(serviceUrl, "/pass", folderId ? { folderId: folderId } : {});
    var data = null;
    try { data = await res.json(); } catch (e) { /* handled below */ }
    if (!res.ok || !data || !data.token) throw fail((data && data.error) || "The upload service is not available.", res.status);
    return data;
  }

  // One request to Box with upload progress. Resolves { status, body }.
  function send(method, url, token, headers, body, onBytes) {
    return new Promise(function (resolve, reject) {
      var x = new XMLHttpRequest();
      x.open(method, url);
      x.setRequestHeader("Authorization", "Bearer " + token);
      Object.keys(headers || {}).forEach(function (k) { x.setRequestHeader(k, headers[k]); });
      if (onBytes) x.upload.onprogress = function (ev) { onBytes(ev.loaded); };
      x.onload = function () {
        var parsed = null;
        try { parsed = JSON.parse(x.responseText); } catch (e) { /* not JSON */ }
        resolve({ status: x.status, body: parsed });
      };
      x.onerror = function () { reject(fail("The connection to Box was interrupted.")); };
      x.send(body);
    });
  }

  function boxError(r, what) {
    var b = r.body || {};
    return fail(what + " (Box said " + r.status + (b.code ? ", " + b.code : "") + ").", r.status, b.code);
  }

  function wait(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }

  async function sha1(blob) {
    var hash = await crypto.subtle.digest("SHA-1", await blob.arrayBuffer());
    var bytes = new Uint8Array(hash), s = "";
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s);
  }

  async function simple(zip, name, st, onProgress) {
    for (var attempt = 1; ; attempt++) {
      var form = new FormData();
      form.append("attributes", JSON.stringify({ name: name, parent: { id: st.pass.folderId } }));
      form.append("file", zip, name);
      var r = await send("POST", UPLOAD + "/files/content", st.pass.token, {}, form, function (n) { onProgress(Math.min(n, zip.size)); });
      if (r.status === 401 && attempt <= 2) { st.pass = await getPass(st.serviceUrl, st.pass.folderId); continue; }
      if (r.status !== 201) throw boxError(r, "Box did not accept " + name);
      return r.body.entries[0];
    }
  }

  async function chunked(zip, name, st, onProgress) {
    var r = await send("POST", UPLOAD + "/files/upload_sessions", st.pass.token, { "Content-Type": "application/json" },
      JSON.stringify({ folder_id: st.pass.folderId, file_size: zip.size, file_name: name }));
    if (r.status !== 201) throw boxError(r, "Box did not start the upload");
    var session = r.body, size = session.part_size, parts = [];
    var base = UPLOAD + "/files/upload_sessions/" + session.id;

    for (var start = 0; start < zip.size; start += size) {
      var end = Math.min(start + size, zip.size);
      var piece = zip.slice(start, end);
      var digest = "sha=" + (await sha1(piece));
      var done = false;
      for (var attempt = 1; !done; attempt++) {
        try {
          var p = await send("PUT", base, st.pass.token,
            { "Content-Type": "application/octet-stream", "Digest": digest, "Content-Range": "bytes " + start + "-" + (end - 1) + "/" + zip.size },
            piece, (function (s) { return function (n) { onProgress(Math.min(s + n, zip.size)); }; })(start));
          if (p.status === 401 && attempt <= 2) { st.pass = await getPass(st.serviceUrl, st.pass.folderId); continue; }
          if (p.status !== 200) throw boxError(p, "Box did not accept part of the upload");
          parts.push(p.body.part);
          done = true;
        } catch (err) {
          if (attempt >= 4 || (err.status && err.status < 500 && err.status !== 0)) throw err;
          await wait(1500 * attempt); // brief network trouble: try the same part again
        }
      }
    }

    var whole = "sha=" + (await sha1(zip));
    for (var tries = 0; tries < 20; tries++) {
      var c = await send("POST", base + "/commit", st.pass.token, { "Content-Type": "application/json", "Digest": whole }, JSON.stringify({ parts: parts }));
      if (c.status === 201) return c.body.entries[0];
      if (c.status === 202) { await wait(3000); continue; } // Box is still assembling the parts
      if (c.status === 401 && tries < 2) { st.pass = await getPass(st.serviceUrl, st.pass.folderId); continue; }
      throw boxError(c, "Box did not finish the upload");
    }
    throw fail("Box took too long to finish the upload.");
  }

  // Uploads every { name, blob } in `files` into a new folder, then asks the
  // service to name that folder `folderName`. onProgress(bytesDone, bytesTotal,
  // currentFileName). Resolves { folder, count, bytes } with the folder's final
  // name (the date and time are added if the applicant has submitted before).
  async function uploadFiles(files, folderName, serviceUrl, onProgress) {
    onProgress = onProgress || function () {};
    var total = files.reduce(function (sum, f) { return sum + f.blob.size; }, 0);
    var st = { serviceUrl: serviceUrl, pass: await getPass(serviceUrl) };
    var before = 0;
    for (var i = 0; i < files.length; i++) {
      var f = files[i];
      var go = f.blob.size > SIMPLE_LIMIT ? chunked : simple;
      await go(f.blob, f.name, st, (function (base, nm) { return function (n) { onProgress(base + n, total, nm); }; })(before, f.name));
      before += f.blob.size;
      onProgress(before, total, f.name);
    }

    var why = "";
    for (var attempt = 1; attempt <= 3; attempt++) {
      try {
        var res = await ask(serviceUrl, "/done", { folderId: st.pass.folderId, name: folderName, count: files.length });
        var info = await res.json();
        if (res.ok && info.folder) return { folder: info.folder, count: files.length, bytes: total };
        why = info.error || "";
        if (res.status < 500) break; // the service has answered; asking again will not help
      } catch (e) { /* network trouble: try again */ }
      await wait(2000 * attempt);
    }
    throw fail(why || "The files were sent but the submission could not be confirmed.");
  }

  window.CMUpload = { uploadFiles: uploadFiles };
})();
