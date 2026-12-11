import { api } from "../../api/endpoints";
import { Button, Empty, ErrorNotice, Loading } from "../../components/ui";
import { formatDate, initials } from "../../lib/format";
import { usePagedApi } from "../../lib/useApi";

const PAGE_SIZE = 50;

export function AdminCustomers() {
  const customers = usePagedApi(
    (skip, limit) => api.customers({ skip, limit }),
    "customers",
    PAGE_SIZE,
  );
  return (
    <section className="page admin-page" aria-labelledby="customers-title">
      <div className="page-head">
        <h1 id="customers-title">Customers</h1>
        <p className="muted">
          Read only. A demo admin sees e-mail addresses masked and can&rsquo;t change accounts,
          roles or passwords.
        </p>
      </div>
      <ErrorNotice error={customers.error} onRetry={customers.reload} />
      {customers.loading && customers.items.length === 0 ? (
        <Loading label="Loading customers" />
      ) : customers.items.length === 0 && !customers.error ? (
        <Empty title="No customers" />
      ) : (
        <table className="table">
          <caption className="visually-hidden">Customers</caption>
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">E-mail</th>
              <th scope="col">Role</th>
              <th scope="col">Account</th>
              <th scope="col">Since</th>
            </tr>
          </thead>
          <tbody>
            {customers.items.map((customer) => (
              <tr key={customer.id}>
                <td data-label="Name">
                  <span className="cell-person">
                    <b className="avatar" aria-hidden="true">
                      {initials(customer.full_name)}
                    </b>
                    {customer.full_name}
                  </span>
                </td>
                <td data-label="E-mail">
                  <code>{customer.email}</code>
                </td>
                <td data-label="Role">{customer.is_admin ? "Admin" : "Customer"}</td>
                <td data-label="Account">
                  {customer.is_demo ? <span className="badge badge-demo">Demo</span> : "Own"}
                </td>
                <td data-label="Since">{formatDate(customer.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {customers.more && (
        <div className="load-more">
          <Button busy={customers.loading} onClick={customers.loadMore}>
            Load more
          </Button>
        </div>
      )}
    </section>
  );
}
