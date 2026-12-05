import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Avatar,
  Button,
  Card,
  Form,
  Input,
  Modal,
  Popconfirm,
  Select,
  Space,
  Switch,
  Table,
  Tag,
  Tooltip,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  DeleteOutlined,
  EditOutlined,
  FileOutlined,
  KeyOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  UserAddOutlined,
  UserOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import { useAuth } from "../context/AuthContext";
import { useUsers } from "../hooks/useUsers";
import {
  USER_ROLE_OPTIONS,
  type CreateUserRequest,
  type UpdateProfileRequest,
  type User,
} from "../api/users.service";
import { resolveMediaUrl } from "../utils/media";

const PAGE_SIZE = 10;

const ROLE_TAG_COLORS: Record<string, string> = {
  admin: "blue",
  surveyor: "green",
  planner: "purple",
  officer: "orange",
};

interface PasswordFormValues {
  new_password: string;
  confirm_password: string;
}

export default function UsersRolesPage() {
  const { user: authUser } = useAuth();
  const {
    users,
    paginatedData,
    loading: loadingUsers,
    error: usersError,
    fetchUsers,
    createUser,
    updateUserByAdmin,
    updateUserPasswordByAdmin,
    deleteUser,
  } = useUsers();

  const [currentPage, setCurrentPage] = useState(1);
  const [searchText, setSearchText] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [submittingCreate, setSubmittingCreate] = useState(false);
  const [createForm] = Form.useForm<CreateUserRequest>();

  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [submittingEdit, setSubmittingEdit] = useState(false);
  const [editForm] = Form.useForm<UpdateProfileRequest>();

  const [passwordTargetUser, setPasswordTargetUser] = useState<User | null>(
    null,
  );
  const [submittingPassword, setSubmittingPassword] = useState(false);
  const [passwordForm] = Form.useForm<PasswordFormValues>();

  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchText.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchText]);

  const loadUsersPage = useCallback(
    (page: number, search?: string) => {
      fetchUsers(page, PAGE_SIZE, search || undefined);
    },
    [fetchUsers],
  );

  useEffect(() => {
    loadUsersPage(currentPage, debouncedSearch);
  }, [currentPage, debouncedSearch, loadUsersPage]);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchesRole = roleFilter === "all" || u.role === roleFilter;
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" ? u.is_active : !u.is_active);
      return matchesRole && matchesStatus;
    });
  }, [users, roleFilter, statusFilter]);

  const handleSearchChange = (value: string) => {
    setSearchText(value);
    if (currentPage !== 1) {
      setCurrentPage(1);
    }
  };

  const handleOpenEditModal = (record: User) => {
    setEditingUser(record);
    editForm.setFieldsValue({
      name: record.name,
      email: record.email,
      role: record.role,
      is_active: record.is_active,
    });
  };

  const handleEditUser = async (values: UpdateProfileRequest) => {
    if (!editingUser) return;
    setSubmittingEdit(true);
    try {
      await updateUserByAdmin(editingUser.id, {
        name: values.name.trim(),
        email: values.email.trim(),
        role: values.role,
        is_active: Boolean(values.is_active),
      });
      setEditingUser(null);
      editForm.resetFields();
      loadUsersPage(currentPage, debouncedSearch);
    } finally {
      setSubmittingEdit(false);
    }
  };

  const handleOpenPasswordModal = (record: User) => {
    setPasswordTargetUser(record);
    passwordForm.resetFields();
  };

  const handleUpdateUserPassword = async (values: PasswordFormValues) => {
    if (!passwordTargetUser) return;
    setSubmittingPassword(true);
    try {
      await updateUserPasswordByAdmin(passwordTargetUser.id, {
        new_password: values.new_password,
      });
      setPasswordTargetUser(null);
      passwordForm.resetFields();
    } finally {
      setSubmittingPassword(false);
    }
  };

  const handleDeleteUser = async (id: string) => {
    setActionLoadingId(id);
    try {
      await deleteUser(id);
      const nextPage =
        users.length === 1 && currentPage > 1 ? currentPage - 1 : currentPage;
      if (nextPage !== currentPage) {
        setCurrentPage(nextPage);
      } else {
        loadUsersPage(currentPage, debouncedSearch);
      }
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCreateUser = async (values: CreateUserRequest) => {
    setSubmittingCreate(true);
    try {
      await createUser(values);
      createForm.resetFields();
      setIsAddModalOpen(false);
      if (currentPage !== 1) {
        setCurrentPage(1);
      } else {
        loadUsersPage(1, debouncedSearch);
      }
    } finally {
      setSubmittingCreate(false);
    }
  };

  const totalUsersCount = paginatedData?.total_data ?? users.length;

  const columns: ColumnsType<User> = [
    {
      title: "Pengguna",
      key: "user",
      fixed: "left",
      width: 280,
      sorter: (a, b) => (a.name || "").localeCompare(b.name || ""),
      render: (_, record) => {
        const avatarUrl = record.profile_file_path
          ? resolveMediaUrl(record.profile_file_path)
          : undefined;
        return (
          <div className="flex items-center gap-3 min-w-0">
            <Avatar
              size={38}
              src={avatarUrl}
              icon={<UserOutlined />}
              className="shrink-0"
              style={{
                background: "linear-gradient(135deg, #3b82f6, #6366f1)",
                fontWeight: 600,
              }}
            >
              {record.name?.charAt(0)?.toUpperCase() || "U"}
            </Avatar>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-slate-800 truncate capitalize">
                  {record.name}
                </span>
                {authUser?.id === record.id && (
                  <Tag color="cyan" className="text-[10px] m-0 px-1.5 py-0">
                    Anda
                  </Tag>
                )}
              </div>
              <div className="text-xs text-slate-400 truncate font-mono">
                {record.email}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      title: "Role",
      dataIndex: "role",
      key: "role",
      width: 130,
      sorter: (a, b) => (a.role || "").localeCompare(b.role || ""),
      render: (role: string) => (
        <Tag
          color={ROLE_TAG_COLORS[role] || "default"}
          className="uppercase font-semibold text-[11px] rounded-md"
        >
          {role}
        </Tag>
      ),
    },
    {
      title: "Status",
      dataIndex: "is_active",
      key: "is_active",
      width: 120,
      sorter: (a, b) => Number(a.is_active) - Number(b.is_active),
      render: (isActive: boolean) =>
        isActive ? (
          <Tag
            color="success"
            icon={<CheckCircleOutlined />}
            className="rounded-md text-xs"
          >
            Aktif
          </Tag>
        ) : (
          <Tag
            color="error"
            icon={<CloseCircleOutlined />}
            className="rounded-md text-xs"
          >
            Non-aktif
          </Tag>
        ),
    },
    {
      title: "Login Terakhir",
      dataIndex: "last_login_at",
      key: "last_login_at",
      width: 180,
      sorter: (a, b) =>
        (a.last_login_at || "").localeCompare(b.last_login_at || ""),
      render: (val: string | null | undefined) => (
        <span className="text-xs text-slate-500">
          {val ? dayjs(val).format("DD MMM YYYY, HH:mm") : "Belum pernah"}
        </span>
      ),
    },
    {
      title: "Aksi",
      key: "actions",
      width: 140,
      render: (_, record) => {
        const isSelf = authUser?.id === record.id;
        const isRowLoading = actionLoadingId === record.id;

        return (
          <Space size="small">
            <Tooltip title="Edit Pengguna">
              <Button
                type="text"
                size="small"
                icon={<EditOutlined />}
                className="text-blue-600 hover:bg-blue-50"
                onClick={() => handleOpenEditModal(record)}
              />
            </Tooltip>

            <Tooltip title="Ubah Kata Sandi">
              <Button
                type="text"
                size="small"
                icon={<KeyOutlined />}
                className="text-amber-600 hover:bg-amber-50"
                onClick={() => handleOpenPasswordModal(record)}
              />
            </Tooltip>

            <Popconfirm
              title="Hapus pengguna ini?"
              description="Data pengguna akan dihapus permanen."
              onConfirm={() => handleDeleteUser(record.id)}
              okText="Hapus"
              cancelText="Batal"
              okButtonProps={{ danger: true }}
              disabled={isSelf}
            >
              <Tooltip
                title={
                  isSelf ? "Tidak dapat menghapus akun sendiri" : "Hapus User"
                }
              >
                <Button
                  type="text"
                  size="small"
                  danger
                  loading={isRowLoading}
                  disabled={isSelf}
                  icon={<DeleteOutlined />}
                />
              </Tooltip>
            </Popconfirm>
          </Space>
        );
      },
    },
  ];

  return (
    <div className="space-y-5 pb-10 font-sans">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight mb-1">
            Pengguna & Role
          </h1>
          <p className="text-slate-500 text-xs sm:text-sm m-0">
            Kelola daftar pengguna terdaftar, role akses, dan status akun.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            icon={<ReloadOutlined spin={loadingUsers} />}
            onClick={() => loadUsersPage(currentPage, debouncedSearch)}
            disabled={loadingUsers}
            className="rounded-lg font-medium"
          >
            Refresh Data
          </Button>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => setIsAddModalOpen(true)}
            className="rounded-lg font-medium shadow-xs"
            style={{
              background: "linear-gradient(135deg, #3b82f6, #2563eb)",
              border: "none",
            }}
          >
            Tambah Pengguna
          </Button>
        </div>
      </div>

      {usersError && (
        <Alert
          type="error"
          showIcon
          message="Data pengguna gagal dimuat"
          description={usersError}
          className="rounded-xl"
        />
      )}

      {/* Filter & Table Card */}
      <Card
        className="rounded-2xl border border-gray-100 shadow-xs overflow-hidden"
        styles={{ body: { padding: 0 } }}
      >
        <div className="p-4 border-b border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1">
            <Input
              allowClear
              prefix={<SearchOutlined className="text-slate-400" />}
              placeholder="Cari nama atau email pengguna..."
              value={searchText}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="sm:max-w-xs rounded-lg"
            />

            <Select
              value={roleFilter}
              onChange={setRoleFilter}
              className="w-full sm:w-40"
              options={[
                { value: "all", label: "Semua Role" },
                ...USER_ROLE_OPTIONS,
              ]}
            />

            <Select
              value={statusFilter}
              onChange={setStatusFilter}
              className="w-full sm:w-40"
              options={[
                { value: "all", label: "Semua Status" },
                { value: "active", label: "Aktif" },
                { value: "inactive", label: "Non-aktif" },
              ]}
            />
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1">
              <FileOutlined />
              <span>
                Menampilkan {filteredUsers.length} dari {totalUsersCount}{" "}
                pengguna
              </span>
            </span>
          </div>
        </div>

        <Table<User>
          columns={columns}
          dataSource={filteredUsers}
          rowKey="id"
          loading={loadingUsers}
          scroll={{ x: 800 }}
          pagination={{
            current: currentPage,
            pageSize: PAGE_SIZE,
            total: totalUsersCount,
            showSizeChanger: false,
            onChange: (page) => setCurrentPage(page),
            showTotal: (total, range) =>
              `${range[0]}-${range[1]} dari ${total} pengguna`,
            className: "px-4 py-3",
          }}
        />
      </Card>

      {/* Modal: Tambah Pengguna Baru (POST /auth/register) */}
      <Modal
        title={
          <span className="flex items-center gap-2">
            <UserAddOutlined className="text-blue-600" />
            <span>Tambah Pengguna Baru</span>
          </span>
        }
        open={isAddModalOpen}
        onCancel={() => {
          setIsAddModalOpen(false);
          createForm.resetFields();
        }}
        onOk={() => createForm.submit()}
        confirmLoading={submittingCreate}
        okText="Daftarkan Pengguna"
        cancelText="Batal"
        destroyOnHidden
      >
        <Form
          form={createForm}
          layout="vertical"
          onFinish={handleCreateUser}
          initialValues={{ role: "surveyor" }}
          className="mt-3"
        >
          <Form.Item
            name="name"
            label="Nama Lengkap"
            rules={[{ required: true, message: "Nama lengkap wajib diisi" }]}
          >
            <Input placeholder="Contoh: Budi Santoso" />
          </Form.Item>

          <Form.Item
            name="email"
            label="Alamat Email"
            rules={[
              { required: true, message: "Email wajib diisi" },
              { type: "email", message: "Format email tidak valid" },
            ]}
          >
            <Input placeholder="nama@domain.com" />
          </Form.Item>

          <Form.Item
            name="password"
            label="Kata Sandi"
            rules={[
              { required: true, message: "Kata sandi wajib diisi" },
              { min: 6, message: "Minimal 6 karakter" },
            ]}
          >
            <Input.Password placeholder="Minimal 6 karakter" />
          </Form.Item>

          <Form.Item
            name="role"
            label="Role Pengguna"
            rules={[{ required: true, message: "Pilih role pengguna" }]}
          >
            <Select options={USER_ROLE_OPTIONS} placeholder="Pilih role" />
          </Form.Item>
        </Form>
      </Modal>

      {/* Modal: Edit Pengguna (PATCH /users/me?user_id=...) */}
      <Modal
        title={
          <span className="flex items-center gap-2">
            <EditOutlined className="text-blue-600" />
            <span>Edit Pengguna</span>
          </span>
        }
        open={Boolean(editingUser)}
        onCancel={() => {
          setEditingUser(null);
          editForm.resetFields();
        }}
        onOk={() => editForm.submit()}
        confirmLoading={submittingEdit}
        okText="Simpan Perubahan"
        cancelText="Batal"
        destroyOnHidden
      >
        <Form
          form={editForm}
          layout="vertical"
          onFinish={handleEditUser}
          className="mt-3"
        >
          <Form.Item
            name="name"
            label="Nama Lengkap"
            rules={[{ required: true, message: "Nama lengkap wajib diisi" }]}
          >
            <Input placeholder="Nama lengkap" />
          </Form.Item>

          <Form.Item
            name="email"
            label="Alamat Email"
            rules={[
              { required: true, message: "Email wajib diisi" },
              { type: "email", message: "Format email tidak valid" },
            ]}
          >
            <Input placeholder="nama@domain.com" />
          </Form.Item>

          <Form.Item
            name="role"
            label="Role Pengguna"
            rules={[{ required: true, message: "Pilih role pengguna" }]}
          >
            <Select options={USER_ROLE_OPTIONS} placeholder="Pilih role" />
          </Form.Item>

          <Form.Item
            name="is_active"
            label="Status Akun"
            valuePropName="checked"
          >
            <Switch
              checkedChildren="Aktif"
              unCheckedChildren="Non-aktif"
              disabled={authUser?.id === editingUser?.id}
            />
          </Form.Item>
        </Form>
      </Modal>

      {/* Modal: Ubah Kata Sandi Pengguna (PATCH /users/me/password?user_id=...) */}
      <Modal
        title={
          <span className="flex items-center gap-2">
            <KeyOutlined className="text-amber-600" />
            <span>Ubah Kata Sandi Pengguna</span>
          </span>
        }
        open={Boolean(passwordTargetUser)}
        onCancel={() => {
          setPasswordTargetUser(null);
          passwordForm.resetFields();
        }}
        onOk={() => passwordForm.submit()}
        confirmLoading={submittingPassword}
        okText="Simpan Kata Sandi"
        cancelText="Batal"
        destroyOnHidden
      >
        {passwordTargetUser && (
          <div className="mb-4 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200/80 text-xs text-slate-600">
            Mengubah kata sandi untuk{" "}
            <strong className="text-slate-800 capitalize">
              {passwordTargetUser.name}
            </strong>{" "}
            (<span className="font-mono">{passwordTargetUser.email}</span>)
          </div>
        )}
        <Form
          form={passwordForm}
          layout="vertical"
          onFinish={handleUpdateUserPassword}
        >
          <Form.Item
            name="new_password"
            label="Kata Sandi Baru"
            rules={[
              { required: true, message: "Kata sandi baru wajib diisi" },
              { min: 6, message: "Minimal 6 karakter" },
            ]}
          >
            <Input.Password placeholder="Minimal 6 karakter" />
          </Form.Item>

          <Form.Item
            name="confirm_password"
            label="Konfirmasi Kata Sandi Baru"
            dependencies={["new_password"]}
            rules={[
              { required: true, message: "Konfirmasi kata sandi wajib diisi" },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue("new_password") === value) {
                    return Promise.resolve();
                  }
                  return Promise.reject(
                    new Error("Konfirmasi kata sandi tidak cocok"),
                  );
                },
              }),
            ]}
          >
            <Input.Password placeholder="Ulangi kata sandi baru" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
