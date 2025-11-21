import { useState, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { updatePost } from '@/api/posts';
import { Image, Video, X, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

const EditPostDialog = ({ post, onClose, onUpdate }) => {
  const [text, setText] = useState(post.text || '');
  const [image, setImage] = useState(null);
  const [video, setVideo] = useState(null);
  const [imagePreview, setImagePreview] = useState(post.image || null);
  const [videoPreview, setVideoPreview] = useState(post.video || null);
  const [loading, setLoading] = useState(false);
  const imageInputRef = useRef(null);
  const videoInputRef = useRef(null);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.type.startsWith('image/')) {
        setImage(file);
        setVideo(null);
        setVideoPreview(null);
        const reader = new FileReader();
        reader.onloadend = () => {
          setImagePreview(reader.result);
        };
        reader.readAsDataURL(file);
      } else {
        toast.error('Please select an image file');
      }
    }
  };

  const handleVideoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.type.startsWith('video/')) {
        setVideo(file);
        setImage(null);
        setImagePreview(null);
        const reader = new FileReader();
        reader.onloadend = () => {
          setVideoPreview(reader.result);
        };
        reader.readAsDataURL(file);
      } else {
        toast.error('Please select a video file');
      }
    }
  };

  const removeImage = () => {
    setImage(null);
    setImagePreview(null);
    if (imageInputRef.current) {
      imageInputRef.current.value = '';
    }
  };

  const removeVideo = () => {
    setVideo(null);
    setVideoPreview(null);
    if (videoInputRef.current) {
      videoInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);
      const formData = new FormData();
      if (text.trim()) formData.append('text', text.trim());
      if (image) formData.append('image', image);
      if (video) formData.append('video', video);

      const response = await updatePost(post._id, formData);
      toast.success('Post updated successfully!');
      
      if (onUpdate) {
        onUpdate(response.data);
      }
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to update post');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="bg-white border-gray-200 max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-gray-900">Edit Post</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Textarea
            placeholder="What's on your mind?"
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="min-h-[100px] bg-gray-50 border-gray-300 text-gray-900 placeholder:text-gray-400 resize-none"
          />

          {imagePreview && (
            <div className="relative">
              <img
                src={imagePreview}
                alt="Preview"
                className="w-full max-h-96 object-contain rounded-lg"
              />
              <Button
                type="button"
                variant="destructive"
                size="icon"
                className="absolute top-2 right-2"
                onClick={removeImage}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          )}

          {videoPreview && (
            <div className="relative">
              <video
                src={videoPreview}
                controls
                className="w-full max-h-96 rounded-lg"
              />
              <Button
                type="button"
                variant="destructive"
                size="icon"
                className="absolute top-2 right-2"
                onClick={removeVideo}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          )}

          <div className="flex items-center space-x-2">
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="hidden"
              id="edit-image-input"
            />
            <label htmlFor="edit-image-input">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-[#0077b5] hover:text-[#005885]"
              >
                <Image className="h-5 w-5 mr-2 text-[#0077b5]" />
                {imagePreview ? 'Change Photo' : 'Add Photo'}
              </Button>
            </label>

            <input
              ref={videoInputRef}
              type="file"
              accept="video/*"
              onChange={handleVideoChange}
              className="hidden"
              id="edit-video-input"
            />
            <label htmlFor="edit-video-input">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-[#0077b5] hover:text-[#005885]"
              >
                <Video className="h-5 w-5 mr-2 text-[#0077b5]" />
                {videoPreview ? 'Change Video' : 'Add Video'}
              </Button>
            </label>
          </div>

          <div className="flex justify-end space-x-2">
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              className="text-[#0077b5] hover:text-[#005885]"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="bg-[#0077b5] hover:bg-[#005885] text-white"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Updating...
                </>
              ) : (
                'Update'
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default EditPostDialog;

