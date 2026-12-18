import { useCallback, useEffect, useState } from "react";
import {
  getAllUsers,
  updateUserRole,
  deleteUser,
} from "../../services/userService";
import Pagination from "../../components/common/Pagination";

const Users = () => {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);

  const reloadUsers = useCallback(async () => {
    try {
      const data = await getAllUsers({ page, limit: 12, search });
      setUsers(data.users || []);
      setTotalPages(data.totalPages || 1);
      setTotalUsers(data.totalUsers || 0);
    } catch (error) {
      console.log(error);
    }
  }, [page, search]);

  useEffect(() => {
    let ignore = false;
    async function init() {
      try {
        const data = await getAllUsers({ page, limit: 12, search });
        if (!ignore) {
          setUsers(data.users || []);
          setTotalPages(data.totalPages || 1);
          setTotalUsers(data.totalUsers || 0);
        }
      } catch (error) {
        console.log(error);
      }
    }
    init();
    return () => {
      ignore = true;
    };
  }, [page, search]);

  const handleRoleChange = async (id, role) => {
    try {
      await updateUserRole(id, role);
      await reloadUsers();
    } catch (error) {
      console.log(error);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete user?")) return;

    try {
      await deleteUser(id);
      await reloadUsers();
    } catch (error) {
      console.log(error);
    }
  };

  return (
    <div style={{ maxWidth: "1200px", margin: "40px auto", padding: "0 16px" }}>
      <h1>Manage Users ({totalUsers})</h1>

      <input
        type="text"
        placeholder="Search user by name or email..."
        value={search}
        onChange={(e) => {
          setPage(1);
          setSearch(e.target.value);
        }}
        style={{
          width: "100%",
          padding: "12px",
          marginBottom: "20px",
          border: "1px solid #ddd",
          borderRadius: "8px",
        }}
      />

      {users.map((user) => (
        <div
          key={user._id}
          style={{
            border: "1px solid #ddd",
            padding: "15px",
            marginBottom: "15px",
            borderRadius: "10px",
          }}
        >
          <h3>{user.name}</h3>
          <p>{user.email}</p>
          <p>Role: {user.role}</p>

          <select
            value={user.role}
            onChange={(e) => handleRoleChange(user._id, e.target.value)}
          >
            <option value="user">User</option>
            <option value="admin">Admin</option>
          </select>

          <button
            onClick={() => handleDelete(user._id)}
            style={{
              marginLeft: "15px",
              background: "red",
              color: "white",
              border: "none",
              padding: "8px 12px",
            }}
          >
            Delete
          </button>
        </div>
      ))}

      <Pagination
        currentPage={page}
        totalPages={totalPages}
        totalItems={totalUsers}
        pageSize={12}
        onPageChange={(next) => setPage(next)}
      />
    </div>
  );
};

export default Users;
