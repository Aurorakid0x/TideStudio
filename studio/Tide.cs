using System;
using System.IO;
using System.Drawing;
using System.Windows.Forms;
using System.Text;
using System.Reflection;
using System.Diagnostics;
using System.Text.RegularExpressions;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Web.WebView2.Core;

class Tide : Form {
    readonly WebView2 view = new WebView2();
    readonly string root;
    readonly bool test;
    bool ready, canClose, closing;
    string smoke = "";
    [STAThread]
    static void Main(string[] args) {
        bool test = args.Length>0 && args[0]=="--smoke";
        bool first;
        using(var gate = new System.Threading.Mutex(true, test?"Local\\TideDeskTest":"Local\\TideDeskStudio1",out first)){
            if(!first){MessageBox.Show("潮汐已在运行，请切换到已打开的窗口。");return;}
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new Tide(test));
        }
    }
    Tide(bool testing){
        test=testing;
        root=Path.Combine(test?Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"Smoke"):Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments),"TideStudio");
        Text="潮汐  ·  本地剧情工作台  1.3"; BackColor=Color.FromArgb(22,28,34);
        MinimumSize=new Size(1060,660); Size=new Size(1500,940); StartPosition=FormStartPosition.CenterScreen;
        Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        if(test){ShowInTaskbar=false;Opacity=0;}
        else WindowState=FormWindowState.Maximized;
        view.SizeChanged+=(a,b)=>{if(view.CoreWebView2!=null)view.ZoomFactor=Math.Min(1.0,Math.Max(0.65,view.ClientSize.Width/1100.0));};view.Dock=DockStyle.Fill;view.DefaultBackgroundColor=BackColor;Controls.Add(view);
        Load+=Boot;
        FormClosing+=(s,e)=>{
            if(!ready || canClose)return;
            e.Cancel=true;
            if(closing){
                if(MessageBox.Show("保存仍未完成。强制退出可能丢失最新改动，仍要退出吗？","潮汐",MessageBoxButtons.YesNo)==DialogResult.Yes)e.Cancel=false;
                return;
            }
            closing=true; Send("closing");
        };
    }
    void Send(string msg){view.CoreWebView2.PostWebMessageAsString(msg);}
    async void Boot(object s,EventArgs e){
        try {
            Directory.CreateDirectory(root);Directory.CreateDirectory(Path.Combine(root,"History"));
            view.CreationProperties=new CoreWebView2CreationProperties{UserDataFolder=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),test?"TideDeskTest":"TideDesk","WebView")};
            await view.EnsureCoreWebView2Async();
            var web=view.CoreWebView2;
            web.Settings.AreDefaultContextMenusEnabled=false;
            web.Settings.AreBrowserAcceleratorKeysEnabled=false;
            web.Settings.AreDevToolsEnabled=false;
            web.Settings.IsStatusBarEnabled=false;
            web.NewWindowRequested+=(a,b)=>b.Handled=true;
            web.NavigationStarting+=(a,b)=>{if(ready || b.Uri!="about:blank" && !b.Uri.StartsWith("data:text/html")) b.Cancel=true;};
            web.WebMessageReceived+=Message;
            using(var sr=new StreamReader(Assembly.GetExecutingAssembly().GetManifestResourceStream("desk")))web.NavigateToString(sr.ReadToEnd());
        }catch(Exception ex){Fail(ex.Message);Close();}
    }
    void Fail(string text){
        if(test)File.WriteAllText(Path.Combine(root,"error.txt"),text);
        else MessageBox.Show(text,"潮汐");
    }
    void Message(object sender,CoreWebView2WebMessageReceivedEventArgs e){
        try{
            string raw=e.TryGetWebMessageAsString();
            string[] p=raw.Split(new char[]{'|'},4);
            switch(p[0]){
            case "load":
                foreach(string path in Directory.GetFiles(root,"*.tide.json")){
                    Send("book|"+File.ReadAllText(path));
                }
                string last=Path.Combine(root,"last.txt");
                ready=true;Send((test?"smoke|":"ready|")+(File.Exists(last)?File.ReadAllText(last):""));break;
            case "folder":Process.Start("explorer.exe","\""+root+"\"");break;
            case "save":
                if(!Regex.IsMatch(p[1],"^[a-z0-9_]{4,70}$"))throw new Exception("作品编号无效");
                string file=Path.Combine(root,p[1]+".tide.json");
                var temp=file+".tmp";
                File.WriteAllText(temp,p[3],new UTF8Encoding(false));
                if(File.Exists(file)){
                    var backup=Path.Combine(root,"History",p[1]+"-"+DateTime.Now.ToString("yyyyMMdd-HH")+".tide.json");
                    File.Replace(temp,file,File.Exists(backup)?null:backup);
                }else File.Move(temp,file);
                File.WriteAllText(Path.Combine(root,"last.txt"),p[1]);
                if(test)smoke=File.ReadAllText(file);
                Send("saved|"+p[2]);break;
            case "export":
                using(var dialog=new SaveFileDialog()){
                    dialog.InitialDirectory=Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments);
                    dialog.FileName=Regex.Replace(p[1],@"[^\w\- ]","_")+ (p[2]=="txt"?".txt":".tide.json");
                    dialog.Filter=p[2]=="txt"?"剧本文本|*.txt":"潮汐作品|*.json";
                    if(dialog.ShowDialog(this)==DialogResult.OK){
                        if(dialog.FileName.StartsWith(root+Path.DirectorySeparatorChar,StringComparison.OrdinalIgnoreCase))throw new Exception("请另选备份目录，避免覆盖作品库。");
                        File.WriteAllText(dialog.FileName,p[3],new UTF8Encoding(p[2]=="txt"));Send("exported");
                    }
                }break;
            case "closed":if(test)File.WriteAllText(Path.Combine(root,"closed.txt"),"PASS");canClose=true;BeginInvoke((Action)Close);break;
            case "blocked":closing=false;break;
            case "passed":if(test){File.WriteAllText(Path.Combine(root,"result.txt"),smoke.Contains("原生存档验证")?"PASS":"FAIL");BeginInvoke((Action)Close);}break;
            case "error":if(test){Fail(raw);canClose=true;BeginInvoke((Action)Close);}break;
            }
        }catch(Exception ex){closing=false;Send("failed|"+ex.Message);if(test){Fail(ex.Message);canClose=true;Close();}}
    }
}
