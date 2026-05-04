fn main() {
    cc::Build::new().file("shim.c").compile("shim");
    tauri_build::build()
}
