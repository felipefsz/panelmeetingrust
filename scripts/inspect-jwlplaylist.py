#!/usr/bin/env python3
"""Inspect a .jwlplaylist ZIP/SQLite package without modifying it."""
import argparse, hashlib, json, os, sqlite3, sys, zipfile
from pathlib import PurePosixPath

MAX_UPLOAD = 512 * 1024 * 1024
MAX_DB = 50 * 1024 * 1024
MAX_ENTRIES = 25000
MAX_UNCOMPRESSED = 4 * 1024 * 1024 * 1024

def inspect(path):
    if not path.lower().endswith(".jwlplaylist"):
        raise ValueError("A extensão deve ser .jwlplaylist")
    if os.path.getsize(path) <= 0 or os.path.getsize(path) > MAX_UPLOAD:
        raise ValueError("Arquivo vazio ou acima de 512 MB")
    with zipfile.ZipFile(path) as z:
        entries = z.infolist()
        if len(entries) > MAX_ENTRIES: raise ValueError("Entradas demais")
        total = 0
        names = set()
        for e in entries:
            pp = PurePosixPath(e.filename.replace("\\\\","/"))
            if pp.is_absolute() or ".." in pp.parts: raise ValueError("Caminho ZIP inseguro")
            total += e.file_size
            if total > MAX_UNCOMPRESSED: raise ValueError("Descompactação excede 4 GB")
            names.add(e.filename)
        if "manifest.json" not in names or "userData.db" not in names:
            raise ValueError("Manifesto ou userData.db ausente")
        manifest = json.loads(z.read("manifest.json"))
        db = z.read("userData.db")
        if len(db) > MAX_DB: raise ValueError("Banco acima de 50 MB")
        import tempfile
        with tempfile.NamedTemporaryFile(suffix=".db") as f:
            f.write(db); f.flush()
            con = sqlite3.connect(f.name)
            con.row_factory = sqlite3.Row
            tables = {r[0] for r in con.execute("SELECT name FROM sqlite_master WHERE type='table'")}
            if "PlaylistItem" not in tables: raise ValueError("Tabela PlaylistItem ausente")
            items = []
            for row in con.execute("SELECT * FROM PlaylistItem ORDER BY PlaylistItemId"):
                pid = row["PlaylistItemId"]
                thumbnail_path = row["ThumbnailFilePath"] if "ThumbnailFilePath" in row.keys() else None
                thumbnail = None
                if thumbnail_path and "IndependentMedia" in tables:
                    thumb = con.execute("SELECT OriginalFilename,FilePath,MimeType,Hash FROM IndependentMedia WHERE FilePath=?", (thumbnail_path,)).fetchone()
                    if thumb:
                        thumb_entry = thumb["FilePath"]
                        thumb_present = thumb_entry in names
                        thumb_hash = hashlib.sha256(z.read(thumb_entry)).hexdigest().lower() if thumb_present else ""
                        thumbnail = {"filename": thumb["OriginalFilename"], "archivePath": thumb_entry,
                                     "mimeType": thumb["MimeType"], "sha256": thumb["Hash"],
                                     "archiveEntryPresent": thumb_present,
                                     "archiveHashMatches": bool(thumb_present and thumb_hash == str(thumb["Hash"]).lower())}
                local = []
                if "PlaylistItemIndependentMediaMap" in tables and "IndependentMedia" in tables:
                    q = """SELECT m.DurationTicks,i.OriginalFilename,i.FilePath,i.MimeType,i.Hash
                           FROM PlaylistItemIndependentMediaMap m
                           JOIN IndependentMedia i ON i.IndependentMediaId=m.IndependentMediaId
                           WHERE m.PlaylistItemId=? ORDER BY i.IndependentMediaId"""
                    for media in con.execute(q,(pid,)):
                        path_in_zip = media["FilePath"]
                        local.append({
                            "filename": media["OriginalFilename"], "archivePath": path_in_zip,
                            "mimeType": media["MimeType"], "durationTicks": media["DurationTicks"], "sha256": media["Hash"],
                            "archiveEntryPresent": path_in_zip in names,
                            "archiveHashMatches": (hashlib.sha256(z.read(path_in_zip)).hexdigest().lower() == str(media["Hash"]).lower()) if path_in_zip in names else False
                        })
                refs = []
                if "PlaylistItemLocationMap" in tables and "Location" in tables:
                    q = """SELECT l.KeySymbol,l.Track,l.IssueTagNumber,l.MepsLanguage,l.Type,
                                  m.MajorMultimediaType,m.BaseDurationTicks
                           FROM PlaylistItemLocationMap m JOIN Location l ON l.LocationId=m.LocationId
                           WHERE m.PlaylistItemId=?"""
                    refs = [dict(r) for r in con.execute(q,(pid,))]
                items.append({
                    "playlistItemId": pid, "title": row["Label"], "accuracy": row["Accuracy"],
                    "endAction": row["EndAction"], "thumbnail": thumbnail,
                    "thumbnailAvailable": bool(thumbnail and thumbnail["archiveEntryPresent"] and thumbnail["archiveHashMatches"]),
                    "localMedia": local, "officialReferences": refs
                })
            tag_names = [r[0] for r in con.execute("SELECT Name FROM Tag ORDER BY TagId")] if "Tag" in tables else []
            result = {
                "ok": True, "format": "jwlplaylist", "manifest": manifest,
                "schemaVersion": (manifest.get("userDataBackup") or {}).get("schemaVersion"),
                "schemaTables": sorted(tables), "tagNames": tag_names, "items": items,
                "itemCount": len(items),
                "localMediaCount": sum(len(x["localMedia"]) for x in items),
                "officialReferenceCount": sum(len(x["officialReferences"]) for x in items),
                "thumbnailCount": sum(1 for x in items if x["thumbnailAvailable"]),
                "posterCoverage": {"itemsWithThumbnail": sum(1 for x in items if x["thumbnailAvailable"]), "items": len(items)},
                "readOnly": True, "commitSupported": False,
                "note": "Diagnóstico estrutural; thumbnails são identificadas separadamente dos arquivos principais. Não resolve URLs oficiais nem importa mídias para a biblioteca."
            }
            con.close()
            return result

if __name__ == "__main__":
    ap=argparse.ArgumentParser()
    ap.add_argument("file")
    ap.add_argument("--out")
    a=ap.parse_args()
    try:
        data=inspect(a.file)
        raw=json.dumps(data,ensure_ascii=False,indent=2)
        if a.out:
            with open(a.out,"w",encoding="utf-8") as f: f.write(raw+"\n")
        else: print(raw)
    except Exception as e:
        print(json.dumps({"ok":False,"error":str(e)},ensure_ascii=False),file=sys.stderr)
        sys.exit(2)
