fn main() {
    println!("cargo:rerun-if-changed=cpp");
    let mut d = cc::Build::new();
    d.cpp(true).std("c++20").file("cpp/agir.cpp").flag_if_supported("-Wall").flag_if_supported("-Wextra").opt_level(3);
    // Windows programı yanında DLL istemesin: C++ kütüphanesi içine konur
    if std::env::var("TARGET").is_ok_and(|t| t.ends_with("windows-gnu")) {
        d.cpp_link_stdlib(None);
        let g = d.get_compiler();
        for (ad, dosya) in [("stdc++", "libstdc++.a"), ("winpthread", "libwinpthread.a")] {
            let y = g.to_command().arg(format!("-print-file-name={dosya}")).output().ok().and_then(|o| String::from_utf8(o.stdout).ok()).unwrap_or_default();
            if let Some(k) = std::path::Path::new(y.trim()).parent() { println!("cargo:rustc-link-search=native={}", k.display()); }
            println!("cargo:rustc-link-lib=static={ad}");
        }
    }
    d.compile("agir");
}
