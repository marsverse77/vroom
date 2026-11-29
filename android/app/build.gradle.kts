plugins { id("com.android.application") }
android {
    namespace = "com.vroombuddies.game"
    compileSdk = 35
    buildFeatures { buildConfig = true }
    defaultConfig { applicationId = "com.vroombuddies.game"; minSdk = 26; targetSdk = 35; versionCode = 2; versionName = "1.0.0" }
    buildTypes { release { isMinifyEnabled = false; signingConfig = signingConfigs.getByName("debug") } }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
}
dependencies { implementation("androidx.webkit:webkit:1.12.1") }
