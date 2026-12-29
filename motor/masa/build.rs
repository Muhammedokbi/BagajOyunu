//! Windows programına simge ve ad koyar; öbür sistemlerde bir şey yapmaz.
fn main() {
    println!("cargo:rerun-if-changed=../ikon");
    if std::env::var("CARGO_CFG_TARGET_OS").as_deref() != Ok("windows") { return; }
    let mut r = winresource::WindowsResource::new();
    r.set_icon("../ikon/motor.ico").set("ProductName", "Bagaj Motoru").set("FileDescription", "Bagaj Motoru").set("CompanyName", "Bagaj Studio").set("LegalCopyright", "Bagaj Studio");
    if let Err(e) = r.compile() { println!("cargo:warning=simge konamadı: {e}"); }
}
