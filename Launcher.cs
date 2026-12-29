using System;
using System.IO;
using System.Windows.Forms;
using System.Diagnostics;
using System.Threading;
class LavenderLite {
 const string Title="浅紫云境 · 轻量启动器";
 static bool Busy(){return Process.GetProcessesByName("ChatGPT").Length>0;}
 static void Alert(string s){MessageBox.Show(s,Title,MessageBoxButtons.OK,MessageBoxIcon.Information);}
 static string FindNode(){
   var standard=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),@"nodejs\node.exe");
   if(File.Exists(standard))return standard;
   foreach(var raw in (Environment.GetEnvironmentVariable("PATH")??"").Split(';')){
     var dir=raw.Trim().Trim('"');
     if(dir.Length<3 || dir[1]!=':' || dir[2]!='\\')continue;
     try{
       var candidate=Path.Combine(dir,"node.exe");
       if(File.Exists(candidate))return candidate;
     }catch(ArgumentException){}
   }
   return null;
 }
 static bool PrepareWallpaper(string root){
   var output=Path.Combine(root,"wallpaper.png");
   if(File.Exists(output))return true;
   using(var picker=new OpenFileDialog{Title="选择壁纸（将在启动器旁保存 PNG 副本）",Filter="图片|*.png;*.jpg;*.jpeg",RestoreDirectory=true}){
     if(picker.ShowDialog()!=DialogResult.OK)return false;
     try{
       using(var image=System.Drawing.Image.FromFile(picker.FileName)){
         if((long)image.Width*image.Height>24000000){Alert("图片超过 2400 万像素，请先缩小。");return false;}
         using(var data=new MemoryStream()){
           image.Save(data,System.Drawing.Imaging.ImageFormat.Png);
           if(data.Length>12*1024*1024){Alert("转换后的 PNG 超过 12 MiB，请先缩小。");return false;}
           data.Position=0;
           using(var file=new FileStream(output,FileMode.CreateNew,FileAccess.Write))data.CopyTo(file);
         }
       }
       return true;
     }catch(Exception){Alert("无法读取图片或写入 wallpaper.png，请检查图片和目录权限。");return false;}
   }
 }
 [STAThread]static void Main(string[] args){
 bool check=args.Length==1&&args[0]=="--check"; bool first; using(var m=new Mutex(true,@"Local\LavenderLite.single.2",out first)){
 if(!first){Environment.ExitCode=3;if(!check)Alert("启动器已在等待，请不要重复打开。");return;}
 try{
 var root=AppDomain.CurrentDomain.BaseDirectory;
 var node=FindNode();
 if(node==null){Environment.ExitCode=7;if(!check)Alert("请安装 Node.js 22.15+ 并加入 PATH。");return;}
 var v=FileVersionInfo.GetVersionInfo(node);
 if(v.FileMajorPart<22 || (v.FileMajorPart==22 && v.FileMinorPart<15)){
   Environment.ExitCode=7;if(!check)Alert("请升级 Node.js 至 22.15 或更高版本。");return;
 }
 foreach(string f in new[]{"panel.cjs","launch.cjs","theme.css"})if(!File.Exists(Path.Combine(root,f))){Environment.ExitCode=2;if(!check)Alert("请完整解压后再打开。缺少 "+f);return;}

 if(!check){
 string note=Busy()?"GPT 还在运行。确认后将等待最多 3 分钟。请保存工作，再从托盘完全退出 GPT。启动器不会强制关闭它。":"确认后将启动你的 ChatGPT 并加载壁纸。";
 if(MessageBox.Show(note+"\n\n本次运行将打开本机调试端口，其他本机程序可能访问登录会话。仅在可信设备上使用。启动器不会常驻，调试端口要完全退出 GPT 才会关闭。\n\n继续吗？",Title,MessageBoxButtons.YesNo,MessageBoxIcon.Warning,MessageBoxDefaultButton.Button2)!=DialogResult.Yes)return;
 if(!PrepareWallpaper(root))return; if(Busy()){
 using(var window=new Form{Text=Title,Width=406,Height=170,StartPosition=FormStartPosition.CenterScreen,FormBorderStyle=FormBorderStyle.FixedDialog,MaximizeBox=false}){
 var info=new Label{Left=20,Top=20,Width=355,Height=50,Text="请保存工作，从托盘完全退出 ChatGPT。"};
 var cancel=new Button{Left=244,Top=75,Width=120,Height=32,Text="取消等待",DialogResult=DialogResult.Cancel};window.Controls.Add(info);window.Controls.Add(cancel);window.CancelButton=cancel;
 using(var tick=new System.Windows.Forms.Timer{Interval=1000}){int left=180;
 tick.Tick+=(o,e)=>{if(!Busy()){window.DialogResult=DialogResult.OK;return;}if(--left<=0){window.DialogResult=DialogResult.Cancel;return;}info.Text="请保存工作，从托盘完全退出 ChatGPT。\n等待退出后自动启动，还剩 "+left+" 秒。";};tick.Start();if(window.ShowDialog()!=DialogResult.OK)return;}
 }}
 }
 var psi=new ProcessStartInfo(node,check?"launch.cjs --check":"launch.cjs"){WorkingDirectory=root,CreateNoWindow=true,UseShellExecute=false,RedirectStandardOutput=true};
 psi.EnvironmentVariables.Remove("NODE_OPTIONS");psi.EnvironmentVariables.Remove("NODE_PATH");
 using(var p=Process.Start(psi)){
 if(!p.WaitForExit(75000)){p.Kill();if(!check)Alert("加载超时。请完全退出 GPT 并正常重开。");Environment.ExitCode=8;return;}
 Environment.ExitCode=p.ExitCode;if(check||p.ExitCode==0)return;
 string r=p.ExitCode==2?"未找到商店版或主题文件。":p.ExitCode==3?"检测到 GPT 仍在运行，请先完全退出。":p.ExitCode==4?"未检测到调试连接。":p.ExitCode==5?"未找到兼容的 GPT 主页面。":p.ExitCode==6?"客户端未能加载主题。":"无法验证本机连接或环境。";
 Alert(r+"\n若已打开 GPT，请完全退出，再用官方快捷方式正常启动。");}
 }catch(Exception){Environment.ExitCode=9;if(!check)Alert("启动器无法完成操作。请检查文件是否完整，若已启动请完全退出 GPT。");}
 }}
}

