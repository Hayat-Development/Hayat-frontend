import { useLayoutEffect, useState } from "react";
import { Link } from "react-router-dom";
import "../styles/landing.css";

function Brand() {
  return <Link to="/" className="brand-lockup text-decoration-none" aria-label="حياة — الرئيسية">
    <img className="symbol-logo" src="/assets/img/hayat-logo-symbol.png" alt="" />
    <span><strong>حياة</strong><small dir="ltr">HAYAT</small></span>
  </Link>;
}

function PublicHeader() {
  const [open, setOpen] = useState(false);

  return <>
    <a className="skip-link" href="#main-content">تجاوز إلى المحتوى</a>
    <header className="navbar navbar-expand-lg public-header">
      <div className="container-xl">
        <Brand />
        <button type="button" className="navbar-toggler ms-auto d-lg-none" aria-expanded={open}
          aria-controls="public-menu" aria-label={open ? "إغلاق القائمة" : "فتح القائمة"}
          onClick={() => setOpen((current) => !current)}>
          <span className="navbar-toggler-icon" />
        </button>
        <nav className={`collapse navbar-collapse${open ? " show" : ""}`} id="public-menu" aria-label="التنقل الرئيسي">
          <ul className="navbar-nav mx-lg-auto">
            <li className="nav-item"><Link className="nav-link" to="/how-it-works">كيف تعمل حياة؟</Link></li>
            <li className="nav-item"><a className="nav-link" href="/#features" onClick={() => setOpen(false)}>لماذا حياة</a></li>
            <li className="nav-item"><a className="nav-link" href="/#roles" onClick={() => setOpen(false)}>للمتبرعين والمؤسسات</a></li>
          </ul>
          <div className="d-flex flex-wrap gap-2 py-2">
            <Link className="btn btn-outline-secondary" to="/login">تسجيل الدخول</Link>
            <Link className="btn btn-primary" to="/register">انضم كمتبرع</Link>
          </div>
        </nav>
      </div>
    </header>
  </>;
}

function PublicFooter() {
  return <footer className="public-footer">
    <div className="container-xl">
      <div className="row align-items-center g-4">
        <div className="col-md-5">
          <Brand />
          <p className="text-secondary mt-3 mb-0">تواصل يقرّب العطاء. منصة لتنسيق التبرع بالدم، والفحوصات والقرارات الطبية لدى المختصين.</p>
        </div>
        <div className="col-md-7">
          <div className="d-flex flex-wrap gap-4 justify-content-md-end">
            <Link to="/how-it-works">كيف تعمل حياة</Link>
            <Link to="/login">تسجيل الدخول</Link>
            <Link to="/register">انضم كمتبرع</Link>
          </div>
        </div>
      </div>
      <div className="border-top mt-4 pt-3 text-secondary">© 2026 حياة · مشروع تخرج</div>
    </div>
  </footer>;
}

function PublicLayout({ page, children }) {
  useLayoutEffect(() => {
    document.body.dataset.page = page;
    const section = document.getElementById(window.location.hash.slice(1));
    if (section) section.scrollIntoView();
    else window.scrollTo(0, 0);
    return () => { delete document.body.dataset.page; };
  }, [page]);

  return <>
    {page === "home" && <div className="home-donation-backdrop" aria-hidden="true" />}
    <div className="page">
      <PublicHeader />
      <main id="main-content">{children}</main>
      <PublicFooter />
    </div>
  </>;
}

export default function LandingPage() {
  return (
    <PublicLayout page="home">
      <section className="hero-section public-hero">
      <div className="container-xl">
      <div className="row align-items-center g-4 g-lg-5">
      <div className="col-lg-7">
      <div className="eyebrow mb-3"><i className="ti ti-heart-handshake" aria-hidden="true"></i> معًا، نقرّب المسافة بين النداء والعطاء
      </div>
      <h1 className="mb-3">عطاؤك حياة.<br /><span className="text-primary">وأثره أكبر مما تتخيّل.</span>
      </h1>
      <p className="lead mb-0">حياة تجمع المتبرعين وبنوك الدم في مكان واحد. تابع الاحتياج في مدينتك واستجب حين تستطيع.
      </p>
      <div className="d-flex flex-wrap gap-3 hero-actions"><Link to="/register" className="btn btn-primary px-4">انضم كمتبرع <i className="ti ti-arrow-left" aria-hidden="true"></i></Link><Link to="/login" className="btn btn-outline-secondary px-4">تسجيل الدخول</Link>
      </div><Link to="/how-it-works" className="text-link">تعرّف إلى رحلة التبرع <i className="ti ti-arrow-left" aria-hidden="true"></i></Link>
      <div className="d-flex flex-wrap gap-3 mt-4 small text-secondary"><span><i className="ti ti-map-pin" aria-hidden="true"></i> تنسيق حسب المدينة</span><span><i className="ti ti-device-mobile" aria-hidden="true"></i> معك من جوالك</span>
      </div>
      </div>
      <div className="col-lg-5">
      <figure className="hero-image-panel">
      <picture><source type="image/webp" srcSet="/assets/img/backgrounds/donation-arm-640.webp 640w, /assets/img/backgrounds/donation-arm-1200.webp 1200w" sizes="(min-width:992px) 42vw, 100vw" /><img src="/assets/img/backgrounds/donation-arm-1200.jpg" srcSet="/assets/img/backgrounds/donation-arm-640.jpg 640w, /assets/img/backgrounds/donation-arm-1200.jpg 1200w" sizes="(min-width:992px) 42vw, 100vw" width="1200" height="1000" alt="متبرع بالدم أثناء التبرع" fetchPriority="high" decoding="async" />
      </picture><span className="image-label">كلنا أقرب للعطاء</span><figcaption><strong>استجابتك بداية أثر.</strong><span>خطوة منك، وتنسيق أوضح مع بنك الدم.</span></figcaption>
      </figure>
      </div>
      </div>
      </div>
      </section>
      <section className="home-stats" aria-labelledby="home-stats-heading">
      <div className="container-xl">
      <div className="card">
      <div className="home-stats-header">
      <h2 id="home-stats-heading">نظرة على خدمات حياة
      </h2>
      </div>
      <div className="row g-0">
      <div className="col-md-4">
      <div className="home-stat"><span className="avatar bg-red-lt"><i className="ti ti-user-heart" aria-hidden="true"></i></span>
      <div><strong>المتبرعون</strong><span>استجابة للطلبات المطابقة</span>
      </div>
      </div>
      </div>
      <div className="col-md-4">
      <div className="home-stat"><span className="avatar bg-teal-lt"><i className="ti ti-building-hospital" aria-hidden="true"></i></span>
      <div><strong>بنوك الدم</strong><span>نشر الطلبات ومتابعة الردود</span>
      </div>
      </div>
      </div>
      <div className="col-md-4">
      <div className="home-stat"><span className="avatar bg-red-lt"><i className="ti ti-droplet" aria-hidden="true"></i></span>
      <div><strong>التنسيق</strong><span>دعوات وإشعارات داخل المنصة</span>
      </div>
      </div>
      </div>
      </div>
      </div>
      </div>
      </section>
      <section className="section-block soft-section" id="features">
      <div className="container-xl">
      <div className="section-heading"><span className="eyebrow">لماذا حياة؟</span>
      <h2 className="mt-2">تنسيق أوضح، وعطاء أقرب.
      </h2>
      <p>من أول نداء إلى التنسيق مع بنك الدم، كل خطوة في مكانها.
      </p>
      </div>
      <div className="row g-3">
      <div className="col-md-4">
      <article className="card h-100">
      <div className="card-body p-4"><span className="avatar bg-red-lt mb-3"><i className="ti ti-bell-ringing" aria-hidden="true"></i></span>
      <h3>نداء يوصل للشخص المناسب
      </h3>
      <p className="text-secondary mb-0">طلبات موجّهة بحسب الفصيلة المعتمدة والمدينة والتوفر الأولي.
      </p>
      </div>
      </article>
      </div>
      <div className="col-md-4">
      <article className="card h-100">
      <div className="card-body p-4"><span className="avatar bg-teal-lt mb-3"><i className="ti ti-building-hospital" aria-hidden="true"></i></span>
      <h3>صلة واضحة مع بنك الدم
      </h3>
      <p className="text-secondary mb-0">تابع تفاصيل الطلب والجهة، واستجب بما يناسبك.
      </p>
      </div>
      </article>
      </div>
      <div className="col-md-4">
      <article className="card h-100">
      <div className="card-body p-4"><span className="avatar bg-red-lt mb-3"><i className="ti ti-award" aria-hidden="true"></i></span>
      <h3>تنسيق تقدر تتابعه
      </h3>
      <p className="text-secondary mb-0">راجع استجابتك وإشعارات الطلب من حسابك.
      </p>
      </div>
      </article>
      </div>
      </div>
      </div>
      </section>
      <section className="section-block" id="how">
      <div className="container-xl">
      <div className="section-heading"><span className="eyebrow">كيف تعمل حياة؟</span>
      <h2 className="mt-2">ثلاث خطوات، وأثر بيكمل.
      </h2>
      </div>
      <div className="row g-4">
      <div className="col-md-4">
      <div className="card h-100">
      <div className="card-body p-4">
      <div className="step-number h2 mb-3">01
      </div>
      <h3>أنشئ حسابك
      </h3>
      <p className="text-secondary mb-0">أضف فصيلتك ومنطقتك وبيانات التواصل، ثم أكّد بريدك الإلكتروني.
      </p>
      </div>
      </div>
      </div>
      <div className="col-md-4">
      <div className="card h-100">
      <div className="card-body p-4">
      <div className="step-number h2 mb-3">02
      </div>
      <h3>استجب لنداء قريب
      </h3>
      <p className="text-secondary mb-0">اطّلع على الطلبات المناسبة. عند القبول، تنسّق مع جهة واحدة وتُخفى النداءات الأخرى مؤقتًا.
      </p>
      </div>
      </div>
      </div>
      <div className="col-md-4">
      <div className="card h-100">
      <div className="card-body p-4">
      <div className="step-number h2 mb-3">03
      </div>
      <h3>نسّق مع المؤسسة
      </h3>
      <p className="text-secondary mb-0">تابع التنسيق وتعليمات الطلب من حسابك، وللمؤسسة القرار الطبي النهائي.
      </p>
      </div>
      </div>
      </div>
      </div>
      <div className="medical-note mt-4"><i className="ti ti-stethoscope" aria-hidden="true"></i> حياة تنسّق التبرع ولا تتخذ قرارات طبية. الأهلية النهائية والفحوصات والتوافق الطبي مسؤولية الجهة الطبية المختصة. قبول الطلب لا يعني حدوث التبرع.
      </div>
      </div>
      </section>
      <section className="section-block soft-section" id="roles">
      <div className="container-xl">
      <div className="section-heading">
      <h2>مساحة لكل طرف في رحلة العطاء
      </h2>
      </div>
      <div className="row g-4">
      <div className="col-md-6">
      <div className="card h-100">
      <div className="card-body p-4"><span className="avatar bg-red-lt mb-3"><i className="ti ti-user-heart" aria-hidden="true"></i></span>
      <h3>أنا متبرع
      </h3>
      <p className="text-secondary">طلبات مناسبة وإشعارات وملف شخصي في مساحة واحدة.
      </p><Link to="/register" className="btn btn-primary">أنشئ حساب متبرع <i className="ti ti-arrow-left" aria-hidden="true"></i></Link>
      </div>
      </div>
      </div>
      <div className="col-md-6">
      <div className="card h-100">
      <div className="card-body p-4"><span className="avatar bg-teal-lt mb-3"><i className="ti ti-building-hospital" aria-hidden="true"></i></span>
      <h3>نحن بنك دم
      </h3>
      <p className="text-secondary">نظّم الطلبات وتابع الردود وأرسل الدعوات. ينشئ مدير النظام حساب المؤسسة وممثلها.
      </p><Link to="/login" className="btn btn-outline-secondary">دخول المؤسسة <i className="ti ti-arrow-left" aria-hidden="true"></i></Link>
      </div>
      </div>
      </div>
      </div>
      </div>
      </section>
      <section className="section-block">
      <div className="container-lg" style={{ maxWidth: 820 }}>
      <div className="section-heading"><span className="eyebrow">قبل ما تبدأ</span>
      <h2 className="mt-2">إجابات تهمّك
      </h2>
      </div>
      <div className="accordion" id="faq">
      <details className="accordion-item"><summary className="accordion-button">ممكن أسجّل وأنا ما بعرف فصيلة دمي؟</summary>
      <div className="accordion-body text-secondary">نعم، اختر «لا أعرف». تظهر لك الطلبات المطابقة بعد اعتماد فصيلتك من المؤسسة واستيفاء شروط الترشيح.
      </div>
      </details>
      <details className="accordion-item"><summary className="accordion-button">شو بيصير لما أقبل طلب؟</summary>
      <div className="accordion-body text-secondary">بيبدأ التنسيق مع بنك الدم، وبتقدر تتابع الطلب أو تتراجع عن الاستجابة من حسابك.
      </div>
      </details>
      <details className="accordion-item"><summary className="accordion-button">مين بسجّل تاريخ آخر تبرع؟</summary>
      <div className="accordion-body text-secondary">فريق المؤسسة بسجّل التاريخ، وبتقدر تشوفه من ملفك الشخصي.
      </div>
      </details>
      <details className="accordion-item"><summary className="accordion-button">كيف بتدخل المؤسسة على المنصة؟</summary>
      <div className="accordion-body text-secondary">مدير النظام بينشئ حساب المؤسسة وممثلها الرسمي، وبعدها بيدخل الفريق من شاشة تسجيل الدخول.
      </div>
      </details>
      </div>
      </div>
      </section>
      <section className="section-block pt-0">
      <div className="container-xl">
      <div className="card bg-teal-lt">
      <div className="card-body p-4 p-md-5 d-flex align-items-center justify-content-between flex-wrap gap-4">
      <div>
      <h2 className="mb-2">خطوتك بسيطة، وأثرها حياة.
      </h2>
      <p className="mb-0">ابدأ من حسابك، وخلّي عطاؤك أقرب.
      </p>
      </div><a className="btn btn-primary px-4" href="register.html">ابدأ مع حياة <i className="ti ti-arrow-left" aria-hidden="true"></i></a>
      </div>
      </div>
      </div>
      </section>
    </PublicLayout>
  );
}

export function HowItWorksPage() {
  return (
    <PublicLayout page="how">
      <section className="how-intro">
      <div className="container-xl"><Link to="/" className="text-link"><i className="ti ti-arrow-right" aria-hidden="true"></i> الرئيسية</Link>
      <div><span className="eyebrow d-block mt-4">من النداء إلى الأثر</span>
      <h1>كيف تعمل حياة؟
      </h1>
      <p className="lead">كل خطوة إلها معنى: المؤسسة تنشر احتياجها، المتبرع يستجيب، والمؤسسة تتابع التنسيق معه. خلّينا نمشي الرحلة معًا.
      </p>
      </div>
      <div className="medical-note mt-4"><i className="ti ti-stethoscope" aria-hidden="true"></i> حياة تنسّق التبرع ولا تتخذ قرارات طبية. الفحص والقرار الطبي النهائي والتوافق مسؤولية الجهة الطبية المختصة.
      </div>
      </div>
      </section>
      <section className="section-block pt-4" aria-labelledby="donor-journey">
      <div className="container-xl">
      <div className="section-heading text-start"><span className="eyebrow">رحلتك كمتبرع</span>
      <h2 id="donor-journey" className="mt-2">من أول حساب، إلى التنسيق مع المؤسسة.
      </h2>
      </div>
      <div className="row g-3">
      <div className="col-md-6 col-lg-3">
      <article className="card h-100 journey-step">
      <div className="card-body"><span className="step-number">01</span>
      <h3>أنشئ حسابك وأكّد بريدك
      </h3>
      <p className="text-secondary">اختار مدينتك ومنطقتك، ثم أدخل رمز التحقق من بريدك. تقدر تختار «لا أعرف» إذا ما بتعرف فصيلتك.
      </p>
      </div>
      </article>
      </div>
      <div className="col-md-6 col-lg-3">
      <article className="card h-100 journey-step">
      <div className="card-body"><span className="step-number">02</span>
      <h3>اطّلع على النداء المناسب
      </h3>
      <p className="text-secondary">تظهر النداءات حسب الفصيلة المعتمدة والمدينة والتوفر الأولي. اقرأ تفاصيل المؤسسة والاحتياج، ثم اقبل أو اعتذر.
      </p>
      </div>
      </article>
      </div>
      <div className="col-md-6 col-lg-3">
      <article className="card h-100 journey-step">
      <div className="card-body"><span className="step-number">03</span>
      <h3>تابع التنسيق مع جهة واحدة
      </h3>
      <p className="text-secondary">بعد القبول تظهر «بانتظار التنسيق»، وتُخفى النداءات الأخرى مؤقتًا. تقدر تتراجع عن استجابتك إذا ما قدرت تكمّل.
      </p>
      </div>
      </article>
      </div>
      <div className="col-md-6 col-lg-3">
      <article className="card h-100 journey-step">
      <div className="card-body"><span className="step-number">04</span>
      <h3>اتّبع تعليمات المؤسسة
      </h3>
      <p className="text-secondary">راجع مكان الحضور ووسيلة التواصل في تفاصيل الطلب. الفحص النهائي مسؤولية المؤسسة.
      </p>
      </div>
      </article>
      </div>
      </div>
      <div className="card public-info-banner mt-4">
      <div className="card-body journey-note"><strong>قبولك استجابة، والتبرع خطوة مستقلة.</strong> طلب المؤسسة يبقى متاحًا لباقي المرشحين حتى يُغلق. القبول يبدأ التنسيق مع المؤسسة.
      </div>
      </div>
      </div>
      </section>
      <section className="section-block soft-section" aria-labelledby="bank-journey">
      <div className="container-xl">
      <div className="row g-4 align-items-start">
      <div className="col-lg-5"><span className="eyebrow">دور بنك الدم</span>
      <h2 id="bank-journey" className="mt-2">تنسيق واضح داخل المؤسسة.
      </h2>
      <p className="text-secondary">ينشئ مدير النظام المؤسسة وحساب ممثلها الرسمي. ويضيف الممثل موظفي مؤسسته؛ لكل مؤسسة طلباتها واستجاباتها.
      </p><Link to="/login" className="btn btn-outline-secondary">دخول المؤسسة <i className="ti ti-arrow-left" aria-hidden="true"></i></Link>
      </div>
      <div className="col-lg-7">
      <div className="card">
      <div className="card-body p-4">
      <ol className="how-role-list">
      <li><strong>نشر الاحتياج:</strong> تحديد الفصيلة والوحدات والأولوية، وإظهار النداء للمرشحين أوليًا.
      </li>
      <li><strong>متابعة الردود:</strong> مراجعة من قبل أو اعتذر، مع فصل عدد الاستجابات عن الوحدات المؤكدة.
      </li>
      <li><strong>دعوة المرشحين:</strong> الفريق يرسل دعوة للمتبرع المناسب من تفاصيل الطلب.
      </li>
      <li><strong>متابعة الإشعارات:</strong> الفريق براجع إشعارات القبول والاعتذار والتراجع.
      </li>
      </ol>
      </div>
      </div>
      </div>
      </div>
      </div>
      </section>
      <section className="section-block pt-0">
      <div className="container-xl">
      <div className="card bg-teal-lt">
      <div className="card-body p-4 d-flex align-items-center justify-content-between gap-3 flex-wrap">
      <div>
      <h2 className="mb-1">جاهز تجرّب الرحلة؟
      </h2>
      <p className="mb-0">ابدأ بحساب متبرع، أو سجّل دخولك إذا عندك حساب.
      </p>
      </div>
      <div className="d-flex gap-2 flex-wrap"><Link to="/register" className="btn btn-primary">أنشئ حسابًا</Link><Link to="/login" className="btn btn-outline-secondary">تسجيل الدخول</Link>
      </div>
      </div>
      </div>
      </div>
      </section>
    </PublicLayout>
  );
}
