'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Payment extends Model {
    static associate(models) {
      Payment.belongsTo(models.Round, { foreignKey: 'roundId', as: 'round' });
      Payment.belongsTo(models.User, { foreignKey: 'userId', as: 'user' });
    }
  }
  Payment.init({
    roundId: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    amount: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    proofUrl: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notNull: { msg: 'Payment proof is required' },
        notEmpty: { msg: 'Payment proof is required' }
      }
    },
    status: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'pending',
      validate: {
        isIn: {
          args: [['pending', 'verified', 'rejected']],
          msg: 'Status must be pending, verified, or rejected'
        }
      }
    },
    aiNote: DataTypes.TEXT
  }, {
    sequelize,
    modelName: 'Payment',
  });
  return Payment;
};
