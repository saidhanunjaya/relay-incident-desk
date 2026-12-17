import mongoose from 'mongoose';
export const stages = ['Open', 'Investigating', 'Resolved'];
export const levels = ['Critical', 'High', 'Medium', 'Low'];
const required = {
  type: String,
  required: true,
  trim: true,
};
const serviceSchema = new mongoose.Schema({
  name: {
    ...required,
    maxlength: 40,
    unique: true,
    lowercase: true,
  },
});
const ticketSchema = new mongoose.Schema(
  {
    title: {
      ...required,
      minlength: 4,
      maxlength: 100,
    },
    service: {
      ...required,
      maxlength: 40,
    },
    severity: {
      ...required,
      enum: levels,
    },
    status: {
      ...required,
      enum: stages,
    },
    owner: {
      ...required,
      maxlength: 50,
    },
    history: [
      {
        message: { ...required, maxlength: 320 },
        status: { type: String, enum: stages },
        at: { type: Date, required: true },
      },
    ],
    revision: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  },
);
const Service = mongoose.model('Service', serviceSchema);
const Incident = mongoose.model('Incident', ticketSchema);

// Both adapters validate with the same schema. A revision guards concurrent edits.
export function makeStore(memory = false) {
  const services = new Map(),
    tickets = new Map();
  return {
    init: async () => {
      if (!memory) await Service.init();
    },
    ping: async () => {
      if (!memory) await mongoose.connection.db.command({ ping: 1 });
    },
    services: async () => (memory ? [...services.keys()] : Service.distinct('name')),
    hasService: async (name) => (memory ? services.has(name) : Service.exists({ name })),
    list: async () => (memory ? [...tickets.values()] : Incident.find().lean()),
    async register(name) {
      const service = new Service({
        name,
      });
      await service.validate();
      if (!memory) return service.save();
      if (services.has(service.name))
        throw Object.assign(new Error(), {
          code: 11000,
        });
      services.set(service.name, service);
      return service;
    },
    async create(fields, demoStart) {
      const now = new Date();
      const ticket = new Incident({
        ...fields,
        createdAt: memory && demoStart ? demoStart : now,
        updatedAt: memory && demoStart ? fields.history.at(-1).at : now,
      });
      await ticket.validate();
      if (!memory) return ticket.save();
      tickets.set(ticket.id, ticket.toObject());
      return ticket;
    },
    async change(id, revision, fields, event) {
      if (!memory)
        return Incident.findOneAndUpdate(
          {
            _id: id,
            revision,
          },
          {
            $set: fields,
            $inc: {
              revision: 1,
            },
            $push: {
              history: event,
            },
          },
          {
            returnDocument: 'after',
            runValidators: true,
          },
        );
      const old = tickets.get(id);
      if (!old || revision !== old.revision) return null;
      const next = {
        ...old,
        ...fields,
        updatedAt: new Date(),
        revision: revision + 1,
        history: [...old.history, event],
      };
      tickets.set(id, next);
      return next;
    },
    async remove(id, revision) {
      if (!memory)
        return Incident.findOneAndDelete({
          _id: id,
          revision,
        });
      return tickets.get(id)?.revision === revision && tickets.delete(id);
    },
  };
}
