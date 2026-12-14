export const SCHEMA_OPTIONS = {
  timestamps: true,
  toJSON: {
    virtuals: true,
    transform(_doc, ret) {
      ret.id = String(ret._id);
      return ret;
    },
  },
  toObject: {
    virtuals: true,
    transform(_doc, ret) {
      ret.id = String(ret._id);
      return ret;
    },
  },
};
