using System;
using System.IO;
using System.Net;
using System.Threading.Tasks;

// File transfers run independently so a large video never blocks panel commands.
public static class PanelFileServer {
    public static void Send(HttpListenerContext context, string path, string mime, bool cache) {
        Task.Run(async delegate {
            try {
                using (var input = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.Read, 65536, true)) {
                    var response = context.Response;
                    long length = input.Length, start = 0, end = length - 1;
                    response.ContentType = mime;
                    response.Headers["Accept-Ranges"] = "bytes";
                    response.Headers["Cache-Control"] = cache ? "public, max-age=3600" : "no-store";
                    response.Headers["X-Content-Type-Options"] = "nosniff";
                    response.Headers["Referrer-Policy"] = "no-referrer";
                    response.Headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()";
                    var range = context.Request.Headers["Range"];
                    if (!String.IsNullOrEmpty(range)) {
                        var match = System.Text.RegularExpressions.Regex.Match(range, @"^bytes=(\d*)-(\d*)$");
                        bool valid = match.Success && (match.Groups[1].Length > 0 || match.Groups[2].Length > 0);
                        if (valid) {
                            long value;
                            if (match.Groups[1].Length == 0) {
                                valid = Int64.TryParse(match.Groups[2].Value, out value) && value > 0;
                                start = Math.Max(0, length - value);
                            } else {
                                valid = Int64.TryParse(match.Groups[1].Value, out start);
                                if (match.Groups[2].Length > 0) {
                                    valid = valid && Int64.TryParse(match.Groups[2].Value, out end);
                                    end = Math.Min(end, length - 1);
                                }
                            }
                        }
                        if (!valid || start > end || start >= length) {
                            response.StatusCode = 416;
                            response.Headers["Content-Range"] = "bytes */" + length;
                            response.ContentLength64 = 0;
                            return;
                        }
                        response.StatusCode = 206;
                        response.Headers["Content-Range"] = String.Format("bytes {0}-{1}/{2}", start, end, length);
                    }
                    response.ContentLength64 = Math.Max(0, end - start + 1);
                    if (context.Request.HttpMethod == "HEAD") return;
                    input.Position = start;
                    var buffer = new byte[65536];
                    long remaining = response.ContentLength64;
                    while (remaining > 0) {
                        int count = await input.ReadAsync(buffer, 0, (int)Math.Min(buffer.Length, remaining));
                        if (count == 0) break;
                        await response.OutputStream.WriteAsync(buffer, 0, count);
                        remaining -= count;
                    }
                }
            } catch (IOException) { }
              catch (HttpListenerException) { }
              catch (ObjectDisposedException) { }
            finally { try { context.Response.Close(); } catch { } }
        });
    }
}

public static class PanelSqlite {
    [System.Runtime.InteropServices.DllImport("winsqlite3.dll", CallingConvention=System.Runtime.InteropServices.CallingConvention.Cdecl)]
    static extern int sqlite3_open_v2(byte[] path, out IntPtr db, int flags, IntPtr vfs);
    [System.Runtime.InteropServices.DllImport("winsqlite3.dll", CallingConvention=System.Runtime.InteropServices.CallingConvention.Cdecl)]
    static extern int sqlite3_prepare_v2(IntPtr db, byte[] sql, int length, out IntPtr stmt, IntPtr tail);
    [System.Runtime.InteropServices.DllImport("winsqlite3.dll", CallingConvention=System.Runtime.InteropServices.CallingConvention.Cdecl)]
    static extern int sqlite3_step(IntPtr stmt);
    [System.Runtime.InteropServices.DllImport("winsqlite3.dll", CallingConvention=System.Runtime.InteropServices.CallingConvention.Cdecl)]
    static extern int sqlite3_column_count(IntPtr stmt);
    [System.Runtime.InteropServices.DllImport("winsqlite3.dll", CallingConvention=System.Runtime.InteropServices.CallingConvention.Cdecl)]
    static extern IntPtr sqlite3_column_name(IntPtr stmt, int index);
    [System.Runtime.InteropServices.DllImport("winsqlite3.dll", CallingConvention=System.Runtime.InteropServices.CallingConvention.Cdecl)]
    static extern IntPtr sqlite3_column_text(IntPtr stmt, int index);
    [System.Runtime.InteropServices.DllImport("winsqlite3.dll", CallingConvention=System.Runtime.InteropServices.CallingConvention.Cdecl)]
    static extern int sqlite3_finalize(IntPtr stmt);
    [System.Runtime.InteropServices.DllImport("winsqlite3.dll", CallingConvention=System.Runtime.InteropServices.CallingConvention.Cdecl)]
    static extern int sqlite3_close(IntPtr db);
    static string Utf8(IntPtr ptr) {
        if(ptr==IntPtr.Zero) return "";
        int count=0; while(System.Runtime.InteropServices.Marshal.ReadByte(ptr,count)!=0) count++;
        byte[] bytes=new byte[count];System.Runtime.InteropServices.Marshal.Copy(ptr,bytes,0,count);
        return System.Text.Encoding.UTF8.GetString(bytes);
    }
    public static System.Collections.Generic.List<System.Collections.Generic.Dictionary<string,string>> Query(string path,string sql) {
        IntPtr db=IntPtr.Zero, stmt=IntPtr.Zero;
        var rows=new System.Collections.Generic.List<System.Collections.Generic.Dictionary<string,string>>();
        try {
            if(sqlite3_open_v2(System.Text.Encoding.UTF8.GetBytes(path+"\0"),out db,1,IntPtr.Zero)!=0) throw new IOException("Unable to open playlist database.");
            var bytes=System.Text.Encoding.UTF8.GetBytes(sql+"\0");
            if(sqlite3_prepare_v2(db,bytes,bytes.Length,out stmt,IntPtr.Zero)!=0) throw new IOException("Unsupported playlist database schema.");
            int result;
            while((result=sqlite3_step(stmt))==100) {
                var row=new System.Collections.Generic.Dictionary<string,string>(StringComparer.OrdinalIgnoreCase);
                for(int i=0;i<sqlite3_column_count(stmt);i++) row[Utf8(sqlite3_column_name(stmt,i))]=Utf8(sqlite3_column_text(stmt,i));
                rows.Add(row);
                if(rows.Count>10000) throw new IOException("Playlist is too large.");
            }
            if(result!=101) throw new IOException("Unable to read playlist database.");
            return rows;
        } finally {if(stmt!=IntPtr.Zero) sqlite3_finalize(stmt);if(db!=IntPtr.Zero) sqlite3_close(db);}
    }
}
