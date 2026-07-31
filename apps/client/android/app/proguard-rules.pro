# Keep all annotations
-keepattributes *Annotation*
-keepattributes JavascriptInterface
-keepattributes Exceptions, InnerClasses, Signature, Deprecated, EnclosingMethod

# Keep Capacitor core - critical for WebView bridge
-keep class com.getcapacitor.** { *; }
-keep class com.getcapacitor.annotation.** { *; }
-dontwarn com.getcapacitor.**

# Keep all @JavascriptInterface methods (WebView bridge)
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# Keep Capacitor plugins
-keep class com.capacitorjs.plugins.** { *; }

# Keep WebView
-keep class android.webkit.** { *; }
-keepclassmembers class * extends android.webkit.WebView {
    public <init>(...);
    public *;
}
-keepclassmembers class * extends android.webkit.WebViewClient {
    public *;
}
-keepclassmembers class * extends android.webkit.WebChromeClient {
    public *;
}

# Keep native methods
-keepclasseswithmembernames class * {
    native <methods>;
}

# Keep serializable
-keepclassmembers class * implements java.io.Serializable {
    static final long serialVersionUID;
    private static final java.io.ObjectStreamField[] serialPersistentFields;
    private void writeObject(java.io.ObjectOutputStream);
    private void readObject(java.io.ObjectInputStream);
    java.lang.Object writeReplace();
    java.lang.Object readResolve();
}

# Keep R classes
-keepclassmembers class **.R$* {
    public static <fields>;
}

# Keep application class
-keep class com.ziwei.app.** { *; }

# Keep AndroidX
-keep class androidx.** { *; }
-dontwarn androidx.**

# Remove debug logging
-assumenosideeffects class android.util.Log {
    public static boolean isLoggable(java.lang.String, int);
    public static int v(...);
    public static int d(...);
    public static int i(...);
}

# Remove source file names
-renamesourcefileattribute SourceFile
-keepattributes SourceFile,LineNumberTable
