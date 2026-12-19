
import { Link } from "react-router-dom";

const PRIORITY_LABELS = {
  normal: "عادي",
  urgent: "عاجل",
  emergency: "طارئ",
};

function responseLabel(response) {
  switch (response?.status) {
    case "accepted":
      return response.is_active
        ? "قبول جارٍ"
        : "قبول منتهٍ";
    case "declined":
      return "تم الاعتذار";
    case "withdrawn":
      return "تم التراجع";
    default:
      return "لم تتم الاستجابة";
  }
}

export default function DonorMatchedRequests({
  requests = [],
  loading = false,
  error = null,
  onRetry,
  query = "",
  onQueryChange,
  sort = "latest",
  onSortChange,
  page = 1,
  lastPage = 1,
  onPageChange,
}) {
  return (
    <section className="donor-panel">
      <div className="donor-panel-header">
        <h2>
          <i className="ti ti-droplet" />
          {" "}طلبات الدم المطابقة
        </h2>
      </div>

      <div className="donor-panel-body">
        <p className="donor-field-hint">
          تابع طلبات التبرع المطابقة لبياناتك
          وتواصل مع المؤسسات المختصة.
        </p>

        <div
          className="donor-form-grid"
          style={{ marginBottom: 20 }}
        >
          <div className="donor-field">
            <label htmlFor="donor-request-search">
              البحث
            </label>

            <input
              id="donor-request-search"
              type="search"
              placeholder="ابحث في الطلبات..."
              value={query}
              onChange={(event) =>
                onQueryChange(event.target.value)
              }
            />
          </div>

          <div className="donor-field">
            <label htmlFor="donor-request-sort">
              ترتيب الطلبات
            </label>

            <select
              id="donor-request-sort"
              value={sort}
              onChange={(event) =>
                onSortChange(event.target.value)
              }
            >
              <option value="latest">الأحدث أولًا</option>
              <option value="oldest">الأقدم أولًا</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div
            role="status"
            aria-label="جارٍ تحميل الطلبات"
          >
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="donor-skeleton"
                style={{
                  height: 110,
                  marginBottom: 12,
                }}
              />
            ))}
          </div>
        ) : error ? (
          <div
            className="donor-alert donor-alert-error"
            role="alert"
          >
            <i className="ti ti-alert-circle" />

            <div>
              <strong>تعذر تحميل طلبات الدم</strong>

              <p>
                يرجى المحاولة مرة أخرى.
              </p>

              <button
                type="button"
                className="donor-btn donor-btn-secondary"
                onClick={onRetry}
              >
                إعادة المحاولة
              </button>
            </div>
          </div>
        ) : requests.length === 0 ? (
          <div
            className="donor-alert donor-alert-info"
            role="status"
          >
            <i className="ti ti-info-circle" />

            <div>
              <strong>
                لا توجد طلبات مطابقة حاليًا
              </strong>

              <p>
                يمكنك متابعة الطلبات الجديدة لاحقًا.
              </p>
            </div>
          </div>
        ) : (
          <>
            <div className="donor-request-list">
              {requests.map((request) => (
                <article
                  key={request.id}
                  className="donor-request-card"
                >
                  <div className="donor-request-top">
                    <span className="donor-request-blood">
                      {request.blood_type || "—"}
                    </span>

                    <div className="donor-request-heading">
                      <h3>
                        {request.bank?.name ||
                          "المؤسسة المختصة"}
                      </h3>

                      <span className="donor-field-hint">
                        طلب تبرع بالدم
                      </span>
                    </div>

                    <span
                      className="donor-request-priority"
                      data-priority={request.priority}
                    >
                      {PRIORITY_LABELS[request.priority] ||
                        request.priority ||
                        "—"}
                    </span>
                  </div>

                  <div className="donor-request-meta">
                    <span>
                      <i className="ti ti-droplet" />
                      {" "}
                      الوحدات المطلوبة: {request.units ?? "—"}
                    </span>

                    <span>
                      <i className="ti ti-message-circle" />
                      {" "}
                      {responseLabel(request.my_response)}
                    </span>
                  </div>

                  <div className="donor-request-footer">
                    <Link
                      to={`/donor/requests/${request.id}`}
                      className="donor-btn donor-btn-secondary"
                    >
                      عرض التفاصيل
                      <i className="ti ti-arrow-left" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>

            {lastPage > 1 && (
              <div className="donor-request-pagination">
                <button
                  type="button"
                  className="donor-btn donor-btn-secondary"
                  disabled={page <= 1}
                  onClick={() => onPageChange(page - 1)}
                >
                  السابق
                </button>

                <span>
                  صفحة {page} من {lastPage}
                </span>

                <button
                  type="button"
                  className="donor-btn donor-btn-secondary"
                  disabled={page >= lastPage}
                  onClick={() => onPageChange(page + 1)}
                >
                  التالي
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
