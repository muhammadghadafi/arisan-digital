'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Group extends Model {
    static associate(models) {
      Group.belongsTo(models.User, { foreignKey: 'adminId', as: 'admin' });
      Group.belongsToMany(models.User, { through: models.Membership, foreignKey: 'groupId', otherKey: 'userId', as: 'members' });
      Group.hasMany(models.Round, { foreignKey: 'groupId', as: 'rounds' });
    }
  }
  Group.init({
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notNull: { msg: 'Name is required' },
        notEmpty: { msg: 'Name is required' }
      }
    },
    amount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        notNull: { msg: 'Amount is required' },
        isInt: { msg: 'Amount must be a number' },
        min: {
          args: [1000],
          msg: 'Amount must be at least 1000'
        }
      }
    },
    period: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notNull: { msg: 'Period is required' },
        isIn: {
          args: [['weekly', 'monthly']],
          msg: 'Period must be weekly or monthly'
        }
      }
    },
    totalSlot: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        notNull: { msg: 'Total slot is required' },
        isInt: { msg: 'Total slot must be a number' },
        min: {
          args: [2],
          msg: 'Total slot must be at least 2'
        }
      }
    },
    inviteCode: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: { msg: 'Invite code already taken' }
    },
    status: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'open',
      validate: {
        isIn: {
          args: [['open', 'running', 'finished']],
          msg: 'Status must be open, running, or finished'
        }
      }
    },
    startDate: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      validate: {
        notNull: { msg: 'Start date is required' },
        isDate: { msg: 'Invalid start date' },
        // Dibandingkan dengan tanggal hari ini menurut WIB (UTC+7)
        isNotPast(value) {
          const today = new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);

          if (value < today) {
            throw new Error('Start date cannot be in the past');
          }
        }
      }
    },
    adminId: {
      type: DataTypes.INTEGER,
      allowNull: false
    }
  }, {
    sequelize,
    modelName: 'Group',
  });
  return Group;
};
