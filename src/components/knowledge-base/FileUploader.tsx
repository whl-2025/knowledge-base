import { useState } from 'react';
import { Progress, Upload, message } from 'antd';
import { InboxOutlined } from '@ant-design/icons';
import { uploadDocument } from '@/api/documents';

const { Dragger } = Upload;

interface FileUploaderProps {
  kbId: string;
  onUploaded?: (docId: string, filename: string) => void;
  onUploadingChange?: (uploading: boolean) => void;
}

export default function FileUploader({ kbId, onUploaded, onUploadingChange }: FileUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadPercent, setUploadPercent] = useState(0);
  const [uploadLabel, setUploadLabel] = useState<string | null>(null);

  const setUploadState = (active: boolean) => {
    setUploading(active);
    onUploadingChange?.(active);
  };

  return (
    <div>
      <Dragger
        multiple
        showUploadList={false}
        disabled={uploading}
        customRequest={async ({ file, onSuccess, onError }) => {
          const uploadFile = file as File;
          setUploadState(true);
          setUploadLabel(uploadFile.name);
          setUploadPercent(0);

          const tick = window.setInterval(() => {
            setUploadPercent((p) => (p >= 90 ? p : p + 8));
          }, 120);

          try {
            const res = await uploadDocument(kbId, uploadFile);
            window.clearInterval(tick);
            if (res.code !== 0) {
              setUploadPercent(0);
              setUploadLabel(null);
              message.error(res.message || '上传失败');
              onError?.(new Error(res.message));
              return;
            }
            setUploadPercent(100);
            message.success(`${uploadFile.name} 已上传`);
            onSuccess?.(res.data);
            const first = res.data.uploaded[0];
            if (first) onUploaded?.(first.doc_id, first.filename);
          } catch {
            window.clearInterval(tick);
            setUploadPercent(0);
            setUploadLabel(null);
            message.error('上传请求失败');
            onError?.(new Error('upload failed'));
          } finally {
            setUploadState(false);
          }
        }}
      >
        <p className="ant-upload-drag-icon">
          <InboxOutlined />
        </p>
        <p className="ant-upload-text">点击或拖拽文件到此处上传</p>
        <p className="ant-upload-hint">上传完成后可进入下一步，解析将在后台自动进行</p>
      </Dragger>

      {uploadLabel != null || uploading ? (
        <div style={{ marginTop: 16 }}>
          <div style={{ marginBottom: 8, fontSize: 13, color: 'rgba(0,0,0,0.65)' }}>
            {uploading ? `正在上传：${uploadLabel ?? ''}` : `已上传：${uploadLabel ?? ''}`}
          </div>
          <Progress
            percent={uploadPercent}
            status={uploading ? 'active' : uploadPercent >= 100 ? 'success' : 'normal'}
          />
        </div>
      ) : null}
    </div>
  );
}
