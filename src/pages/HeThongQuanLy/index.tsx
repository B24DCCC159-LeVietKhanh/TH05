// src/pages/HeThongQuanLy/index.tsx
import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
import {
  Table, Button, Modal, Form, Input, Select, Switch, message,
  Popconfirm, Tag, Card, Row, Col, DatePicker, Descriptions
} from 'antd';
import { EditOutlined, DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import 'antd/dist/antd.css';

const { Option } = Select;
const { TextArea } = Input;

interface Club {
  id: string;
  name: string;
  foundedDate: string;
  description: string;
  leader: string;
  isActive: boolean;
}

interface ActionHistory {
  action: 'Approved' | 'Rejected';
  admin: string;
  timestamp: string;
  reason?: string;
}

interface Registration {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  gender: string;
  address: string;
  skills: string;
  clubId: string;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  rejectReason?: string;
  history: ActionHistory[];
}

const App: React.FC = () => {
  const [clubs, setClubs] = useState<Club[]>([]);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [selectedRows, setSelectedRows] = useState<Registration[]>([]);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingClub, setEditingClub] = useState<Club | null>(null);
  const [detailReg, setDetailReg] = useState<Registration | null>(null);
  const [isDetailModal, setIsDetailModal] = useState(false);
  const [transferModalVisible, setTransferModalVisible] = useState(false);
  const [targetClubId, setTargetClubId] = useState<string>('');
  const [form] = Form.useForm();

  // Load dữ liệu mẫu
  useEffect(() => {
    const savedClubs = localStorage.getItem('clubs');
    const savedRegs = localStorage.getItem('registrations');

    if (savedClubs) {
      setClubs(JSON.parse(savedClubs));
    } else {
      const sampleClubs: Club[] = [
        { id: '1', name: 'CLB Lập trình', foundedDate: '2023-01-15', description: 'CLB chuyên về lập trình', leader: 'Nguyễn Văn A', isActive: true },
        { id: '2', name: 'CLB Tiếng Anh', foundedDate: '2024-03-20', description: 'Nâng cao tiếng Anh', leader: 'Trần Thị B', isActive: true },
      ];
      setClubs(sampleClubs);
      localStorage.setItem('clubs', JSON.stringify(sampleClubs));
    }

    if (savedRegs) setRegistrations(JSON.parse(savedRegs));
  }, []);

  const saveData = (newClubs?: Club[], newRegs?: Registration[]) => {
    if (newClubs) {
      setClubs(newClubs);
      localStorage.setItem('clubs', JSON.stringify(newClubs));
    }
    if (newRegs) {
      setRegistrations(newRegs);
      localStorage.setItem('registrations', JSON.stringify(newRegs));
    }
  };

  // ==================== CLUB ====================
  const handleClubSubmit = (values: any) => {
    const newClub: Club = {
      id: editingClub ? editingClub.id : Date.now().toString(),
      name: values.name,
      foundedDate: values.foundedDate.format('YYYY-MM-DD'),
      description: values.description,
      leader: values.leader,
      isActive: values.isActive ?? true,
    };

    const newClubs = editingClub
      ? clubs.map(c => c.id === editingClub.id ? newClub : c)
      : [...clubs, newClub];

    saveData(newClubs);
    message.success(editingClub ? 'Cập nhật CLB thành công' : 'Thêm CLB thành công');
    setIsModalVisible(false);
    form.resetFields();
    setEditingClub(null);
  };

  const deleteClub = (id: string) => {
    saveData(clubs.filter(c => c.id !== id));
    message.success('Xóa CLB thành công');
  };

  // ==================== REGISTRATION ====================
  const handleApprove = (records: Registration[]) => {
    const now = new Date().toISOString();
    const newRegs: Registration[] = registrations.map(reg => {
      if (records.some(r => r.id === reg.id)) {
        return {
          ...reg,
          status: 'Approved',
          history: [
            ...(reg.history || []),
            { action: 'Approved', admin: 'Admin', timestamp: now }
          ]
        } as Registration;
      }
      return reg;
    });

    saveData(undefined, newRegs);
    setSelectedRows([]);
    message.success(`Đã duyệt ${records.length} đơn`);
  };

  const handleReject = (records: Registration[], reason: string) => {
    const now = new Date().toISOString();
    const newRegs: Registration[] = registrations.map(reg => {
      if (records.some(r => r.id === reg.id)) {
        return {
          ...reg,
          status: 'Rejected',
          rejectReason: reason,
          history: [
            ...(reg.history || []),
            { action: 'Rejected', admin: 'Admin', timestamp: now, reason }
          ]
        } as Registration;
      }
      return reg;
    });

    saveData(undefined, newRegs);
    setSelectedRows([]);
    message.success(`Đã từ chối ${records.length} đơn`);
  };

  const openRejectModal = (records: Registration[]) => {
    Modal.confirm({
      title: `Từ chối ${records.length} đơn`,
      content: <TextArea id="rejectReason" rows={4} placeholder="Nhập lý do từ chối..." />,
      okText: 'Xác nhận từ chối',
      onOk: () => {
        const reason = (document.getElementById('rejectReason') as HTMLTextAreaElement)?.value.trim();
        if (reason) {
          handleReject(records, reason);
        } else {
          message.error('Vui lòng nhập lý do từ chối!');
        }
      }
    });
  };

  // ==================== TRANSFER ====================
  const handleTransfer = () => {
    if (!targetClubId || selectedRows.length === 0) return;

    const newRegs = registrations.map(reg =>
      selectedRows.some(r => r.id === reg.id) ? { ...reg, clubId: targetClubId } : reg
    );

    saveData(undefined, newRegs);
    setTransferModalVisible(false);
    setTargetClubId('');
    setSelectedRows([]);
    message.success(`Đã chuyển ${selectedRows.length} thành viên`);
  };

  // Thống kê
  const pendingCount = registrations.filter(r => r.status === 'Pending').length;
  const approvedCount = registrations.filter(r => r.status === 'Approved').length;
  const rejectedCount = registrations.filter(r => r.status === 'Rejected').length;

  const clubColumns = [
    { title: 'Tên CLB', dataIndex: 'name' },
    { title: 'Ngày thành lập', dataIndex: 'foundedDate', render: (date: string) => dayjs(date).format('DD/MM/YYYY') },
    { title: 'Chủ nhiệm', dataIndex: 'leader' },
    {
      title: 'Hoạt động',
      dataIndex: 'isActive',
      render: (active: boolean) => <Tag color={active ? 'green' : 'red'}>{active ? 'Có' : 'Không'}</Tag>
    },
    {
      title: 'Thao tác',
      render: (_: any, record: Club) => (
        <>
          <Button
            icon={<EditOutlined />}
            size="small"
            onClick={() => {
              setEditingClub(record);
              form.setFieldsValue({ ...record, foundedDate: dayjs(record.foundedDate) });
              setIsModalVisible(true);
            }}
          />
          <Popconfirm title="Xóa CLB?" onConfirm={() => deleteClub(record.id)}>
            <Button icon={<DeleteOutlined />} danger size="small" style={{ marginLeft: 8 }} />
          </Popconfirm>
        </>
      )
    },
  ];

  const regColumns = [
    { title: 'Họ tên', dataIndex: 'fullName' },
    { title: 'Email', dataIndex: 'email' },
    { title: 'SĐT', dataIndex: 'phone' },
    { title: 'CLB', dataIndex: 'clubId', render: (id: string) => clubs.find(c => c.id === id)?.name || 'N/A' },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      render: (s: string) => <Tag color={s === 'Approved' ? 'green' : s === 'Rejected' ? 'red' : 'gold'}>{s}</Tag>
    },
    {
      title: 'Thao tác',
      render: (_: any, record: Registration) => (
        <Button onClick={() => { setDetailReg(record); setIsDetailModal(true); }}>Chi tiết</Button>
      )
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <h1 style={{ textAlign: 'center' }}>Hệ thống Quản lý Câu lạc bộ - TH05</h1>

      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}><Card title="Tổng CLB">{clubs.length}</Card></Col>
        <Col span={6}><Card title="Pending">{pendingCount}</Card></Col>
        <Col span={6}><Card title="Approved">{approvedCount}</Card></Col>
        <Col span={6}><Card title="Rejected">{rejectedCount}</Card></Col>
      </Row>

      {/* 1. Quản lý CLB */}
      <Card title="1. Danh sách Câu lạc bộ" style={{ marginBottom: 24 }}>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => { setEditingClub(null); form.resetFields(); setIsModalVisible(true); }}
          style={{ marginBottom: 16 }}
        >
          Thêm CLB mới
        </Button>
        <Table columns={clubColumns} dataSource={clubs} rowKey="id" />
      </Card>

      {/* 2. Quản lý đơn đăng ký */}
      <Card title="2. Quản lý đơn đăng ký" style={{ marginBottom: 24 }}>
        {selectedRows.length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <Button type="primary" onClick={() => handleApprove(selectedRows)} style={{ marginRight: 8 }}>
              Duyệt {selectedRows.length} đơn
            </Button>
            <Button danger onClick={() => openRejectModal(selectedRows)}>
              Từ chối {selectedRows.length} đơn
            </Button>
          </div>
        )}
        <Table
          rowSelection={{
            selectedRowKeys: selectedRows.map(r => r.id),
            onChange: (_, rows) => setSelectedRows(rows),
          }}
          columns={regColumns}
          dataSource={registrations}
          rowKey="id"
        />
      </Card>

      {/* Modal Thêm/Sửa CLB */}
      <Modal
        title={editingClub ? "Sửa CLB" : "Thêm CLB mới"}
        visible={isModalVisible}
        onOk={() => form.submit()}
        onCancel={() => { setIsModalVisible(false); setEditingClub(null); }}
      >
        <Form form={form} onFinish={handleClubSubmit} layout="vertical">
          <Form.Item name="name" label="Tên CLB" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="foundedDate" label="Ngày thành lập" rules={[{ required: true }]}><DatePicker style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="leader" label="Chủ nhiệm" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="description" label="Mô tả"><TextArea rows={4} /></Form.Item>
          <Form.Item name="isActive" label="Hoạt động" valuePropName="checked"><Switch /></Form.Item>
        </Form>
      </Modal>

      {/* Modal Chi tiết đơn */}
      <Modal
        title="Chi tiết đơn đăng ký"
        visible={isDetailModal}
        onCancel={() => { setIsDetailModal(false); setDetailReg(null); }}
        footer={null}
      >
        {detailReg && (
          <Descriptions bordered column={1}>
            <Descriptions.Item label="Họ tên">{detailReg.fullName}</Descriptions.Item>
            <Descriptions.Item label="Email">{detailReg.email}</Descriptions.Item>
            <Descriptions.Item label="Trạng thái">
              <Tag color={detailReg.status === 'Approved' ? 'green' : detailReg.status === 'Rejected' ? 'red' : 'gold'}>
                {detailReg.status}
              </Tag>
            </Descriptions.Item>
            {detailReg.rejectReason && (
              <Descriptions.Item label="Lý do từ chối">{detailReg.rejectReason}</Descriptions.Item>
            )}
            <Descriptions.Item label="Lịch sử thao tác">
              <ul>
                {detailReg.history?.map((h, i) => (
                  <li key={i}>
                    {h.action} lúc {dayjs(h.timestamp).format('HH:mm DD/MM/YYYY')}
                    {h.reason && ` - ${h.reason}`}
                  </li>
                ))}
              </ul>
            </Descriptions.Item>
          </Descriptions>
        )}
      </Modal>

      {/* Modal Chuyển CLB */}
      <Modal
        title="Chuyển câu lạc bộ"
        visible={transferModalVisible}
        onOk={handleTransfer}
        onCancel={() => { setTransferModalVisible(false); setTargetClubId(''); }}
        okText="Xác nhận chuyển"
      >
        <p>Chuyển <strong>{selectedRows.length}</strong> thành viên sang CLB:</p>
        <Select
          style={{ width: '100%' }}
          placeholder="Chọn CLB đích"
          onChange={setTargetClubId}
          value={targetClubId || undefined}
        >
          {clubs.map(c => <Option key={c.id} value={c.id}>{c.name}</Option>)}
        </Select>
      </Modal>
    </div>
  );
};

ReactDOM.render(<App />, document.getElementById('root'));
