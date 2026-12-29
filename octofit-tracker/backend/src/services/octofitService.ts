import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw Object.assign(new Error('Invalid activity input'), { status: 400 });
  }

  const { userId, teamId, type, minutes } = input as {
    userId?: unknown;
    teamId?: unknown;
    type?: unknown;
    minutes?: unknown;
  };
  const objectIdPattern = /^[a-f\d]{24}$/i;

  if (
    typeof userId !== 'string'
    || typeof teamId !== 'string'
    || typeof type !== 'string'
    || !type.trim()
    || typeof minutes !== 'number'
    || !Number.isFinite(minutes)
    || minutes < 1
  ) {
    throw Object.assign(new Error('Invalid activity input'), { status: 400 });
  }
  if (!objectIdPattern.test(userId) || !objectIdPattern.test(teamId)) {
    throw Object.assign(new Error('Invalid activity reference'), { status: 400 });
  }

  const [user, team] = await Promise.all([
    User.findById(userId).lean(),
    Team.findById(teamId).lean(),
  ]);
  if (!user || !team) {
    throw Object.assign(new Error('Activity references must exist'), { status: 404 });
  }

  return Activity.create({
    user: new mongoose.Types.ObjectId(userId),
    team: new mongoose.Types.ObjectId(teamId),
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw Object.assign(new Error('Invalid team input'), { status: 400 });
  }

  const { name, mascot, members } = input as {
    name?: unknown;
    mascot?: unknown;
    members?: unknown;
  };
  if (typeof name !== 'string' || !name.trim() || typeof mascot !== 'string' || !mascot.trim()) {
    throw Object.assign(new Error('Invalid team input'), { status: 400 });
  }

  const memberIds = members === undefined ? [] : members;
  if (!Array.isArray(memberIds) || memberIds.some((member) => typeof member !== 'string')) {
    throw Object.assign(new Error('Team members must be user IDs'), { status: 400 });
  }

  const objectIds = memberIds.map((member) => {
    if (!mongoose.Types.ObjectId.isValid(member)) {
      throw Object.assign(new Error('Invalid team member ID'), { status: 400 });
    }
    return new mongoose.Types.ObjectId(member);
  });
  const foundUsers = await User.find({ _id: { $in: objectIds } }).lean();
  if (foundUsers.length !== objectIds.length) {
    throw Object.assign(new Error('Team members must exist'), { status: 404 });
  }

  const team = await Team.create({
    name: name.trim(),
    mascot: mascot.trim(),
    members: objectIds,
  });
  await Promise.all([
    User.updateMany({ _id: { $in: objectIds } }, { $set: { team: team._id } }),
    Team.updateMany({ _id: { $ne: team._id }, members: { $in: objectIds } }, { $pull: { members: { $in: objectIds } } }),
  ]);
  return team;
}

export async function getLeaderboard() {
  const entries = await Activity.aggregate([
    {
      $group: {
        _id: '$team',
        totalPoints: { $sum: '$points' },
      },
    },
    {
      $lookup: {
        from: 'teams',
        localField: '_id',
        foreignField: '_id',
        as: 'team',
      },
    },
    { $unwind: '$team' },
    {
      $project: {
        _id: 0,
        teamName: '$team.name',
        totalPoints: 1,
      },
    },
    { $sort: { totalPoints: -1, teamName: 1 } },
  ]);

  return entries.map((entry, index) => ({
    teamName: entry.teamName,
    totalPoints: entry.totalPoints,
    rank: index + 1,
  }));
}

export async function suggestWorkouts(_userEmail: string) {
  const userEmail = _userEmail.trim();
  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) {
    throw Object.assign(new Error('User not found'), { status: 404 });
  }

  const activities = await Activity.find({ user: user._id }).sort({ occurredAt: -1 }).limit(20).lean();
  const typeCounts = new Map<string, number>();
  for (const activity of activities) {
    const type = activity.type.toLowerCase();
    typeCounts.set(type, (typeCounts.get(type) ?? 0) + 1);
  }
  const commonType = [...typeCounts.entries()].sort((left, right) => right[1] - left[1])[0]?.[0];
  const activityFocus = commonType === 'run' || commonType === 'cycle'
    ? 'endurance'
    : commonType === 'strength'
      ? 'strength'
      : commonType === 'walk'
        ? 'mobility'
        : undefined;
  const focus = activityFocus ?? (typeof user.fitnessGoal === 'string' ? user.fitnessGoal.toLowerCase() : undefined);

  const workouts = await Workout.find().lean();
  const matching = workouts.filter((workout) => focus && workout.focus.toLowerCase() === focus);
  const others = workouts.filter((workout) => !focus || workout.focus.toLowerCase() !== focus);
  return [...matching, ...others].map((workout) => ({
    ...workout,
    reason: commonType
      ? `Matched to your ${commonType} activity and ${workout.focus} focus`
      : `Matched to your ${workout.focus} fitness goal`,
  }));
}

export { User };
