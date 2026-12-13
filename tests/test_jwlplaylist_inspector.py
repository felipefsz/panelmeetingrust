import importlib.util, os, tempfile, unittest, zipfile, json, sqlite3
SCRIPT=os.path.join(os.path.dirname(__file__),"..","scripts","inspect-jwlplaylist.py")
spec=importlib.util.spec_from_file_location("inspect_jwlplaylist",SCRIPT)
mod=importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)

class PlaylistInspectorTests(unittest.TestCase):
    def make_package(self, entries):
        f=tempfile.NamedTemporaryFile(suffix=".jwlplaylist",delete=False); f.close()
        with zipfile.ZipFile(f.name,"w") as z:
            for name,data in entries.items(): z.writestr(name,data)
        self.addCleanup(lambda: os.path.exists(f.name) and os.unlink(f.name))
        return f.name
    def test_rejects_wrong_extension(self):
        with self.assertRaises(ValueError): mod.inspect("not-a-playlist.zip")
    def test_rejects_missing_database(self):
        p=self.make_package({"manifest.json":json.dumps({}).encode()})
        with self.assertRaises(ValueError): mod.inspect(p)
    def test_reports_thumbnail_separately_from_media(self):
        dbf=tempfile.NamedTemporaryFile(suffix=".db",delete=False); dbf.close()
        self.addCleanup(lambda: os.path.exists(dbf.name) and os.unlink(dbf.name))
        c=sqlite3.connect(dbf.name)
        c.executescript("""
        CREATE TABLE PlaylistItem(PlaylistItemId INTEGER,Label TEXT,Accuracy INTEGER,EndAction INTEGER,ThumbnailFilePath TEXT);
        CREATE TABLE IndependentMedia(IndependentMediaId INTEGER,OriginalFilename TEXT,FilePath TEXT,MimeType TEXT,Hash TEXT);
        CREATE TABLE PlaylistItemIndependentMediaMap(PlaylistItemId INTEGER,IndependentMediaId INTEGER,DurationTicks INTEGER);
        CREATE TABLE PlaylistItemLocationMap(PlaylistItemId INTEGER,LocationId INTEGER,MajorMultimediaType INTEGER,BaseDurationTicks INTEGER);
        CREATE TABLE Location(LocationId INTEGER,KeySymbol TEXT,Track INTEGER,IssueTagNumber INTEGER,MepsLanguage INTEGER,Type INTEGER);
        CREATE TABLE Tag(TagId INTEGER,Name TEXT);
        """)
        thumb=b"poster-bytes"; media=b"image-bytes"
        import hashlib
        c.execute("INSERT INTO PlaylistItem VALUES(1,'Video demo',1,0,'thumb.jpg')")
        c.execute("INSERT INTO IndependentMedia VALUES(1,'poster.jpg','thumb.jpg','image/jpeg',?)",(hashlib.sha256(thumb).hexdigest(),))
        c.execute("INSERT INTO IndependentMedia VALUES(2,'still.jpg','media.jpg','image/jpeg',?)",(hashlib.sha256(media).hexdigest(),))
        c.execute("INSERT INTO PlaylistItemIndependentMediaMap VALUES(1,2,40000000)")
        c.commit(); c.close()
        with open(dbf.name,"rb") as source_db:
            db_bytes=source_db.read()
        p=self.make_package({"manifest.json":json.dumps({"userDataBackup":{"schemaVersion":16}}).encode(),"userData.db":db_bytes,"thumb.jpg":thumb,"media.jpg":media})
        result=mod.inspect(p)
        self.assertTrue(result["items"][0]["thumbnailAvailable"])
        self.assertEqual(result["items"][0]["thumbnail"]["archivePath"],"thumb.jpg")
        self.assertEqual(result["thumbnailCount"],1)
    def test_rejects_traversal(self):
        p=self.make_package({"manifest.json":b"{}","userData.db":b"db","../escape":b"x"})
        with self.assertRaises(ValueError): mod.inspect(p)

if __name__=="__main__": unittest.main()
