// Minimal .zip writer that runs in the browser.
// Files are stored without compression (audio and video are already
// compressed) and are referenced, not copied, so a 500 MB portfolio does not
// need 500 MB of memory.
(function (root) {
  "use strict";

  var CRC_TABLE = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();

  async function crcOfBlob(blob, onBytes) {
    var crc = 0xffffffff;
    var CHUNK = 4 * 1024 * 1024;
    for (var off = 0; off < blob.size; off += CHUNK) {
      var bytes = new Uint8Array(await blob.slice(off, off + CHUNK).arrayBuffer());
      for (var i = 0; i < bytes.length; i++) {
        crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
      }
      if (onBytes) onBytes(bytes.length);
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function dosDateTime(d) {
    var time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    var date = ((Math.max(d.getFullYear(), 1980) - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    return { time: time, date: date };
  }

  // entries: [{ name: "path/in/zip.ext", blob: Blob }]
  // onProgress(doneBytes, totalBytes) is called while files are being read.
  async function buildZip(entries, onProgress) {
    var total = entries.reduce(function (s, e) { return s + e.blob.size; }, 0);
    if (total >= 0xffffffff || entries.length >= 0xffff) {
      throw new Error("Portfolio is too large for a standard .zip file.");
    }
    var enc = new TextEncoder();
    var stamp = dosDateTime(new Date());
    var parts = [];
    var central = [];
    var offset = 0;
    var done = 0;
    var used = {};

    for (var i = 0; i < entries.length; i++) {
      var name = entries[i].name;
      var blob = entries[i].blob;
      // Never write two entries with the same name.
      var key = name.toLowerCase();
      for (var n = 2; used[key]; n++) {
        var dot = entries[i].name.lastIndexOf(".");
        name = dot > 0
          ? entries[i].name.slice(0, dot) + " (" + n + ")" + entries[i].name.slice(dot)
          : entries[i].name + " (" + n + ")";
        key = name.toLowerCase();
      }
      used[key] = true;

      var nameBytes = enc.encode(name);
      var crc = await crcOfBlob(blob, function (b) {
        done += b;
        if (onProgress) onProgress(done, total);
      });

      var local = new DataView(new ArrayBuffer(30));
      local.setUint32(0, 0x04034b50, true);
      local.setUint16(4, 20, true);        // version needed
      local.setUint16(6, 0x0800, true);    // UTF-8 names
      local.setUint16(8, 0, true);         // stored
      local.setUint16(10, stamp.time, true);
      local.setUint16(12, stamp.date, true);
      local.setUint32(14, crc, true);
      local.setUint32(18, blob.size, true);
      local.setUint32(22, blob.size, true);
      local.setUint16(26, nameBytes.length, true);
      local.setUint16(28, 0, true);
      parts.push(local.buffer, nameBytes, blob);

      var cd = new DataView(new ArrayBuffer(46));
      cd.setUint32(0, 0x02014b50, true);
      cd.setUint16(4, 20, true);
      cd.setUint16(6, 20, true);
      cd.setUint16(8, 0x0800, true);
      cd.setUint16(10, 0, true);
      cd.setUint16(12, stamp.time, true);
      cd.setUint16(14, stamp.date, true);
      cd.setUint32(16, crc, true);
      cd.setUint32(20, blob.size, true);
      cd.setUint32(24, blob.size, true);
      cd.setUint16(28, nameBytes.length, true);
      cd.setUint32(42, offset, true);
      central.push(cd.buffer, nameBytes);

      offset += 30 + nameBytes.length + blob.size;
    }

    var cdSize = central.reduce(function (s, p) { return s + p.byteLength; }, 0);
    var end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, entries.length, true);
    end.setUint16(10, entries.length, true);
    end.setUint32(12, cdSize, true);
    end.setUint32(16, offset, true);

    return new Blob(parts.concat(central, [end.buffer]), { type: "application/zip" });
  }

  root.CMZip = { buildZip: buildZip };
})(window);
