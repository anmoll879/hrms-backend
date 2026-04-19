//src/Utils/chat.js
const Group = require("../Models/Group.model");
const {User} = require("../Models/User.model");


const deleteGroup = async ({ groupId, ownerId }) => {
  const group = await Group.findById(groupId);
  if (!group) throw new Error("Group not found");
  
  if (group.createdBy.toString() !== ownerId) {
    throw new Error("Only the group owner can delete the group");
  }
  
  await Group.findByIdAndDelete(groupId);
  return { message: "Group deleted successfully" };
};


const leaveGroup = async ({ groupId, userId }) => {
  const group = await Group.findById(groupId);
  if (!group) throw new Error("Group not found");

  const memberIndex = group.members.findIndex(
    (member) => member.userId.toString() === userId
  );
  if (memberIndex === -1) throw new Error("You are not a member of this group");

  const user = await User.findById(userId);

  group.members.splice(memberIndex, 1);
  await group.save();


  return { status: 200, message: "You have left the group" };
};


const removeMemberFromGroup = async ({ groupId, memberId, ownerId }) => {
  const group = await Group.findById(groupId);
  if (!group) throw new Error("Group not found");

  console.log("member id : ", memberId);
  console.log("requester id : ", ownerId);
  console.log("group id : ", groupId);

  if (group.createdBy.toString() !== ownerId) {
    throw new Error("Only the group owner can remove members");
  }

  group.members = group.members.filter(
    (member) => member.userId.toString() !== memberId
  );
  await group.save();

  return { message: "Member removed successfully" };
};


module.exports = {
  deleteGroup,
  leaveGroup,
  removeMemberFromGroup,
};