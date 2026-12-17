Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
using System.Windows.Forms;

public static class LowLevelKeyboard {
  public delegate IntPtr HookProc(int nCode, IntPtr wParam, IntPtr lParam);
  [DllImport("user32.dll", CharSet=CharSet.Auto, SetLastError=true)]
  public static extern IntPtr SetWindowsHookEx(int idHook, HookProc lpfn, IntPtr hMod, uint dwThreadId);
  [DllImport("user32.dll", CharSet=CharSet.Auto, SetLastError=true)]
  public static extern bool UnhookWindowsHookEx(IntPtr hhk);
  [DllImport("user32.dll", CharSet=CharSet.Auto)]
  public static extern IntPtr CallNextHookEx(IntPtr hhk, int nCode, IntPtr wParam, IntPtr lParam);
  [DllImport("kernel32.dll", CharSet=CharSet.Auto, SetLastError=true)]
  public static extern IntPtr GetModuleHandle(string lpModuleName);

  private static HookProc proc;
  private static IntPtr hook = IntPtr.Zero;

  public static void Start() {
    proc = Callback;
    hook = SetWindowsHookEx(13, proc, GetModuleHandle(null), 0);
    if (hook == IntPtr.Zero) return;
    Application.Run();
  }

  private static IntPtr Callback(int nCode, IntPtr wParam, IntPtr lParam) {
    if (nCode >= 0 && (wParam == (IntPtr)256 || wParam == (IntPtr)260)) {
      int vk = Marshal.ReadInt32(lParam);
      Console.WriteLine("KEY:DOWN:" + ((Keys)vk).ToString());
    }
    return CallNextHookEx(hook, nCode, wParam, lParam);
  }
}
"@ -ReferencedAssemblies System.Windows.Forms

[LowLevelKeyboard]::Start()
